-- Rosé Finance: real per-user persistence. Apply before the wealth migration.
begin;

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind text not null check (kind in ('checking', 'savings', 'investment', 'cash')),
  opening_balance_cents bigint not null default 0 check (abs(opening_balance_cents) <= 99999999999),
  created_at timestamptz not null default now(),
  unique (id, user_id, context),
  unique (user_id, context, name)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#db4d86' check (color ~ '^#[0-9a-fA-F]{6}$'),
  expense_kind text not null default 'variable' check (expense_kind in ('fixed', 'variable')),
  created_at timestamptz not null default now(),
  unique (id, user_id, context),
  unique (user_id, context, name, type)
);

create table public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  source_transaction_id uuid not null,
  type text not null check (type in ('income', 'expense')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  account_id uuid not null,
  category_id uuid,
  payment_method text check (char_length(payment_method) <= 60),
  notes text check (char_length(notes) <= 2000),
  frequency text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  start_on date not null check (start_on between '1900-01-01' and '2200-12-31'),
  financial_class text not null default 'operational' check (financial_class in ('operational', 'owner_contribution', 'owner_withdrawal')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, user_id, context),
  foreign key (account_id, user_id, context) references public.accounts(id, user_id, context) on delete restrict,
  foreign key (category_id, user_id, context) references public.categories(id, user_id, context) on delete restrict
);

create table public.owner_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  source_account_id uuid not null references public.accounts(id) on delete restrict,
  target_account_id uuid not null references public.accounts(id) on delete restrict,
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  occurred_on date not null check (occurred_on between '1900-01-01' and '2200-12-31'),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  created_at timestamptz not null default now(),
  check (source_account_id <> target_account_id),
  unique (id, user_id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  type text not null check (type in ('income', 'expense', 'transfer')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  occurred_on date not null check (occurred_on between '1900-01-01' and '2200-12-31'),
  account_id uuid not null,
  to_account_id uuid,
  category_id uuid,
  status text not null default 'paid' check (status in ('paid', 'pending')),
  payment_method text check (char_length(payment_method) <= 60),
  notes text check (char_length(notes) <= 2000),
  recurrence text not null default 'none' check (recurrence in ('none', 'weekly', 'monthly', 'yearly')),
  recurrence_id uuid,
  occurrence_date date,
  financial_class text not null default 'operational' check (financial_class in ('operational', 'owner_contribution', 'owner_withdrawal')),
  owner_movement_id uuid,
  created_at timestamptz not null default now(),
  unique (id, user_id, context),
  unique (recurrence_id, occurrence_date),
  foreign key (account_id, user_id, context) references public.accounts(id, user_id, context) on delete restrict,
  foreign key (to_account_id, user_id, context) references public.accounts(id, user_id, context) on delete restrict,
  foreign key (category_id, user_id, context) references public.categories(id, user_id, context) on delete restrict,
  foreign key (recurrence_id, user_id, context) references public.recurring_transactions(id, user_id, context) on delete restrict,
  foreign key (owner_movement_id, user_id) references public.owner_movements(id, user_id) on delete restrict,
  check ((type = 'transfer' and to_account_id is not null and to_account_id <> account_id and category_id is null and recurrence = 'none' and financial_class = 'operational')
    or (type <> 'transfer' and to_account_id is null)),
  check (financial_class <> 'owner_contribution' or type = 'income'),
  check (financial_class <> 'owner_withdrawal' or type = 'expense'),
  check (type = 'transfer' or financial_class <> 'operational' or category_id is not null),
  check ((recurrence_id is null) = (occurrence_date is null))
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  category_id uuid not null,
  month date not null check (extract(day from month) = 1 and month between '1900-01-01' and '2200-12-31'),
  limit_cents bigint not null check (limit_cents between 1 and 99999999999),
  created_at timestamptz not null default now(),
  unique (id, user_id, context),
  unique (user_id, context, category_id, month),
  foreign key (category_id, user_id, context) references public.categories(id, user_id, context) on delete restrict
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  context text not null check (context in ('personal', 'salon')),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  target_cents bigint not null check (target_cents between 1 and 99999999999),
  saved_cents bigint not null default 0 check (saved_cents between 0 and 99999999999),
  target_date date check (target_date between '1900-01-01' and '2200-12-31'),
  created_at timestamptz not null default now(),
  unique (id, user_id, context)
);

create index transactions_user_context_date_idx on public.transactions(user_id, context, occurred_on desc, id);
create index transactions_category_idx on public.transactions(category_id);
create index transactions_account_idx on public.transactions(account_id);
create index transactions_target_idx on public.transactions(to_account_id);
create index recurring_user_context_idx on public.recurring_transactions(user_id, context, active);
create index budgets_user_context_month_idx on public.budgets(user_id, context, month);

-- RLS and explicit grants protect all Data API access, independently of Next.js.
do $$
declare table_name text;
begin
  foreach table_name in array array['accounts','categories','transactions','budgets','goals','recurring_transactions','owner_movements'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('create policy owner_select on public.%I for select to authenticated using ((select auth.uid()) = user_id)', table_name);
    execute format('revoke all on public.%I from anon, authenticated', table_name);
    execute format('grant select on public.%I to authenticated', table_name);
  end loop;
  foreach table_name in array array['accounts','categories','transactions','budgets','goals'] loop
    execute format('create policy owner_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', table_name);
    execute format('create policy owner_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', table_name);
    execute format('create policy owner_delete on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
  end loop;
end $$;

create function public.validate_finance_references() returns trigger language plpgsql set search_path = '' as $$
declare category_type text;
begin
  if tg_table_name = 'transactions' and new.category_id is not null then
    select type into category_type from public.categories where id = new.category_id and user_id = new.user_id and context = new.context;
    if category_type is distinct from new.type then raise exception 'A categoria não corresponde ao tipo do lançamento.' using errcode = '23514'; end if;
  elsif tg_table_name = 'budgets' then
    select type into category_type from public.categories where id = new.category_id and user_id = new.user_id and context = new.context;
    if category_type is distinct from 'expense' then raise exception 'Orçamentos exigem uma categoria de despesa.' using errcode = '23514'; end if;
  end if;
  return new;
end $$;
create trigger validate_transaction_references before insert or update on public.transactions for each row execute function public.validate_finance_references();
create trigger validate_budget_references before insert or update on public.budgets for each row execute function public.validate_finance_references();

create function public.protect_category_type() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.type <> old.type and (exists (select 1 from public.transactions where category_id = old.id)
    or exists (select 1 from public.budgets where category_id = old.id)
    or exists (select 1 from public.recurring_transactions where category_id = old.id)) then
    raise exception 'Uma categoria em uso não pode mudar de tipo.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger protect_category_type before update on public.categories for each row execute function public.protect_category_type();

-- Serialize balance-changing operations with allocations made by the wealth RPCs.
create function public.lock_transaction_accounts() returns trigger language plpgsql set search_path = '' as $$
declare account_ids uuid[] := '{}';
begin
  if tg_op <> 'INSERT' then account_ids := account_ids || array[old.account_id,old.to_account_id]; end if;
  if tg_op <> 'DELETE' then account_ids := account_ids || array[new.account_id,new.to_account_id]; end if;
  perform id from public.accounts where id = any(account_ids) order by id for update;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger a_lock_transaction_accounts before insert or update or delete on public.transactions for each row execute function public.lock_transaction_accounts();

-- Invoker trigger: authenticated DML cannot forge or break a paired owner movement.
create function public.protect_owner_transaction() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') then
    if (tg_op <> 'INSERT' and old.owner_movement_id is not null) or (tg_op <> 'DELETE' and new.owner_movement_id is not null) then
      raise exception 'Altere a movimentação entre contextos como um todo.' using errcode = '23514';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger protect_owner_transaction before insert or update or delete on public.transactions for each row execute function public.protect_owner_transaction();

-- Only the original transaction edits its template; generated occurrences are independent.
create function public.sync_transaction_recurrence() returns trigger language plpgsql security definer set search_path = '' as $$
declare rule_id uuid;
begin
  if tg_op = 'DELETE' then
    update public.recurring_transactions set active = false where source_transaction_id = old.id;
    return old;
  end if;
  if new.recurrence <> 'none' and new.recurrence_id is null then
    if new.type = 'transfer' then raise exception 'Transferências recorrentes não são suportadas.' using errcode = '23514'; end if;
    insert into public.recurring_transactions(user_id,context,source_transaction_id,type,title,amount_cents,account_id,category_id,payment_method,notes,frequency,start_on,financial_class)
    values (new.user_id,new.context,new.id,new.type,new.title,new.amount_cents,new.account_id,new.category_id,new.payment_method,new.notes,new.recurrence,new.occurred_on,new.financial_class)
    returning id into rule_id;
    new.recurrence_id := rule_id;
    new.occurrence_date := new.occurred_on;
  elsif tg_op = 'UPDATE' and old.recurrence_id is not null then
    if new.recurrence = 'none' then
      update public.recurring_transactions set active = false where id = old.recurrence_id and source_transaction_id = old.id;
    else
      update public.recurring_transactions set type = new.type,title = new.title,amount_cents = new.amount_cents,
        account_id = new.account_id,category_id = new.category_id,payment_method = new.payment_method,notes = new.notes,
        frequency = new.recurrence,financial_class = new.financial_class,active = true
      where id = old.recurrence_id and source_transaction_id = old.id;
    end if;
  end if;
  return new;
end $$;
create trigger sync_transaction_recurrence before insert or update or delete on public.transactions for each row execute function public.sync_transaction_recurrence();

create function public.generate_recurring_transactions(p_context text, p_until date) returns integer
language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); rule public.recurring_transactions; next_date date; occurrence_index integer; affected integer; inserted integer := 0;
begin
  if owner_id is null then raise exception 'Autenticação necessária.' using errcode = '42501'; end if;
  if p_context not in ('personal','salon') or p_until is null or p_until > current_date + 1 or p_until < '1900-01-01' then raise exception 'Período inválido.' using errcode = '23514'; end if;
  for rule in select * from public.recurring_transactions where user_id = owner_id and context = p_context and active order by id for update loop
    occurrence_index := 1;
    loop
      next_date := case rule.frequency
        when 'weekly' then rule.start_on + occurrence_index * 7
        when 'monthly' then (rule.start_on + make_interval(months => occurrence_index))::date
        when 'yearly' then (rule.start_on + make_interval(years => occurrence_index))::date end;
      exit when next_date > p_until;
      if occurrence_index > 10000 then raise exception 'Esta recorrência excede o limite de 10.000 ocorrências.' using errcode = '23514'; end if;
      insert into public.transactions(user_id,context,type,title,amount_cents,occurred_on,account_id,category_id,status,payment_method,notes,recurrence,recurrence_id,occurrence_date,financial_class)
      values (owner_id,rule.context,rule.type,rule.title,rule.amount_cents,next_date,rule.account_id,rule.category_id,'pending',rule.payment_method,rule.notes,rule.frequency,rule.id,next_date,rule.financial_class)
      on conflict (recurrence_id, occurrence_date) do nothing;
      get diagnostics affected = row_count;
      inserted := inserted + affected;
      occurrence_index := occurrence_index + 1;
    end loop;
  end loop;
  return inserted;
end $$;

create function public.create_owner_movement(p_source_account_id uuid, p_target_account_id uuid, p_amount_cents bigint, p_occurred_on date, p_title text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid(); source_context text; target_context text; movement_id uuid;
begin
  if owner_id is null then raise exception 'Autenticação necessária.' using errcode = '42501'; end if;
  perform id from public.accounts where id in (p_source_account_id,p_target_account_id) and user_id = owner_id order by id for update;
  select context into source_context from public.accounts where id = p_source_account_id and user_id = owner_id;
  select context into target_context from public.accounts where id = p_target_account_id and user_id = owner_id;
  if source_context is null or target_context is null or source_context = target_context then
    raise exception 'Selecione duas contas suas em contextos diferentes.' using errcode = '23514';
  end if;
  insert into public.owner_movements(user_id,source_account_id,target_account_id,amount_cents,occurred_on,title)
    values(owner_id,p_source_account_id,p_target_account_id,p_amount_cents,p_occurred_on,p_title) returning id into movement_id;
  insert into public.transactions(user_id,context,type,title,amount_cents,occurred_on,account_id,status,financial_class,owner_movement_id)
    values(owner_id,source_context,'expense',p_title,p_amount_cents,p_occurred_on,p_source_account_id,'paid','owner_withdrawal',movement_id),
          (owner_id,target_context,'income',p_title,p_amount_cents,p_occurred_on,p_target_account_id,'paid','owner_contribution',movement_id);
  return movement_id;
end $$;

create function public.delete_owner_movement(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception 'Autenticação necessária.' using errcode = '42501'; end if;
  perform 1 from public.owner_movements where id = p_id and user_id = owner_id for update;
  if not found then raise exception 'Movimentação não encontrada.' using errcode = '42501'; end if;
  delete from public.transactions where owner_movement_id = p_id and user_id = owner_id;
  delete from public.owner_movements where id = p_id and user_id = owner_id;
end $$;

-- Defaults contain no sample money or fake transactions.
create function public.bootstrap_finance_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.accounts(user_id,context,name,kind) values (new.id,'personal','Carteira pessoal','cash'),(new.id,'salon','Caixa do salão','cash') on conflict do nothing;
  insert into public.categories(user_id,context,name,type,expense_kind) values
    (new.id,'personal','Salário','income','variable'),(new.id,'personal','Outras receitas','income','variable'),
    (new.id,'personal','Moradia','expense','fixed'),(new.id,'personal','Alimentação','expense','variable'),(new.id,'personal','Transporte','expense','variable'),(new.id,'personal','Lazer','expense','variable'),
    (new.id,'salon','Atendimentos','income','variable'),(new.id,'salon','Venda de produtos','income','variable'),
    (new.id,'salon','Aluguel','expense','fixed'),(new.id,'salon','Equipe','expense','fixed'),(new.id,'salon','Produtos','expense','variable'),(new.id,'salon','Marketing','expense','variable')
    on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created_finance after insert on auth.users for each row execute function public.bootstrap_finance_user();

insert into public.accounts(user_id,context,name,kind)
select id,'personal','Carteira pessoal','cash' from auth.users union all select id,'salon','Caixa do salão','cash' from auth.users
on conflict do nothing;
insert into public.categories(user_id,context,name,type,expense_kind)
select u.id, c.context,c.name,c.type,c.expense_kind from auth.users u cross join (values
  ('personal','Salário','income','variable'),('personal','Outras receitas','income','variable'),('personal','Moradia','expense','fixed'),('personal','Alimentação','expense','variable'),('personal','Transporte','expense','variable'),('personal','Lazer','expense','variable'),
  ('salon','Atendimentos','income','variable'),('salon','Venda de produtos','income','variable'),('salon','Aluguel','expense','fixed'),('salon','Equipe','expense','fixed'),('salon','Produtos','expense','variable'),('salon','Marketing','expense','variable')
) as c(context,name,type,expense_kind) on conflict do nothing;

revoke all on function public.validate_finance_references() from public;
revoke all on function public.protect_category_type() from public;
revoke all on function public.lock_transaction_accounts() from public;
revoke all on function public.protect_owner_transaction() from public;
revoke all on function public.sync_transaction_recurrence() from public;
revoke all on function public.bootstrap_finance_user() from public;
revoke all on function public.generate_recurring_transactions(text,date) from public;
revoke all on function public.create_owner_movement(uuid,uuid,bigint,date,text) from public;
revoke all on function public.delete_owner_movement(uuid) from public;
grant execute on function public.generate_recurring_transactions(text,date) to authenticated;
grant execute on function public.create_owner_movement(uuid,uuid,bigint,date,text) to authenticated;
grant execute on function public.delete_owner_movement(uuid) to authenticated;

commit;
