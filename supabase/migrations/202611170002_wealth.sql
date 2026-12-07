begin;

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  context text not null check (context in ('personal', 'salon')),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  investment_type text not null,
  institution text not null default '' check (char_length(institution) <= 100),
  started_on date not null,
  current_balance_cents bigint not null default 0 check (current_balance_cents between 0 and 99999999999),
  request_id uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id, context),
  constraint investment_context_type check (
    (context = 'personal' and investment_type in ('fixed_income','stocks','funds','pension','other'))
    or (context = 'salon' and investment_type in ('maintenance','equipment','renovation','working_capital','training','other'))
  )
);

create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  context text not null check (context in ('personal', 'salon')),
  goal_id uuid not null,
  account_id uuid not null,
  type text not null check (type in ('contribution', 'withdrawal')),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  balance_after_cents bigint not null check (balance_after_cents between 0 and 99999999999),
  occurred_on date not null,
  notes text check (char_length(notes) <= 500),
  request_id uuid not null unique,
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id, context) references public.goals(id, user_id, context),
  foreign key (account_id, user_id, context) references public.accounts(id, user_id, context)
);

create table public.investment_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  context text not null check (context in ('personal', 'salon')),
  investment_id uuid not null,
  account_id uuid,
  type text not null check (type in ('contribution', 'withdrawal', 'valuation')),
  amount_cents bigint not null check (amount_cents between 0 and 99999999999),
  balance_after_cents bigint not null check (balance_after_cents between 0 and 99999999999),
  occurred_on date not null,
  notes text check (char_length(notes) <= 500),
  request_id uuid not null unique,
  created_at timestamptz not null default now(),
  foreign key (investment_id, user_id, context) references public.investments(id, user_id, context),
  foreign key (account_id, user_id, context) references public.accounts(id, user_id, context),
  check ((type = 'valuation' and account_id is null and amount_cents = 0)
    or (type <> 'valuation' and account_id is not null and amount_cents > 0))
);

create index investments_owner_context on public.investments(user_id, context);
create index goal_contributions_owner_context on public.goal_contributions(user_id, context, occurred_on);
create index goal_contributions_goal on public.goal_contributions(goal_id, occurred_on);
create index investment_movements_owner_context on public.investment_movements(user_id, context, occurred_on);
create index investment_movements_investment on public.investment_movements(investment_id, occurred_on);

alter table public.investments enable row level security;
alter table public.goal_contributions enable row level security;
alter table public.investment_movements enable row level security;
create policy investments_owner_read on public.investments for select to authenticated using (user_id = (select auth.uid()));
create policy goal_contributions_owner_read on public.goal_contributions for select to authenticated using (user_id = (select auth.uid()));
create policy investment_movements_owner_read on public.investment_movements for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.investments, public.goal_contributions, public.investment_movements from anon, authenticated;
grant select on public.investments, public.goal_contributions, public.investment_movements to authenticated;
revoke insert, update on public.goals from authenticated;
grant insert (user_id, context, name, target_cents, target_date) on public.goals to authenticated;
grant update (name, target_cents, target_date) on public.goals to authenticated;

create function public.wealth_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone coalesce(
    (select name from pg_catalog.pg_timezone_names where name = auth.jwt()->'user_metadata'->>'timezone'),
    'America/Fortaleza'))::date;
$$;

create function public.wealth_account_balance(p_account_id uuid, p_user_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select a.opening_balance_cents
    + coalesce((select sum(case when t.account_id = a.id then
        case when t.type = 'income' then t.amount_cents else -t.amount_cents end
        else t.amount_cents end)
      from public.transactions t where t.user_id = p_user_id and t.status = 'paid'
        and (t.account_id = a.id or (t.type = 'transfer' and t.to_account_id = a.id))), 0)
    + coalesce((select sum(case when g.type = 'withdrawal' then g.amount_cents else -g.amount_cents end)
      from public.goal_contributions g where g.account_id = a.id and g.user_id = p_user_id), 0)
    + coalesce((select sum(case when m.type = 'withdrawal' then m.amount_cents else -m.amount_cents end)
      from public.investment_movements m where m.account_id = a.id and m.user_id = p_user_id and m.type <> 'valuation'), 0)
  from public.accounts a where a.id = p_account_id and a.user_id = p_user_id;
$$;

create function public.wealth_move_goal(
  p_goal_id uuid, p_account_id uuid, p_type text, p_amount_cents bigint,
  p_occurred_on date, p_notes text, p_request_id uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_goal public.goals%rowtype;
  v_user uuid := auth.uid();
  v_balance bigint;
begin
  if v_user is null then raise exception 'Sessão inválida.'; end if;
  if exists (select 1 from public.goal_contributions where request_id = p_request_id and user_id = v_user) then return; end if;
  if p_type not in ('contribution', 'withdrawal') or p_type is null or p_amount_cents is null
    or p_amount_cents not between 1 and 99999999999 or p_request_id is null
    or p_occurred_on is null or p_occurred_on > public.wealth_today() or p_occurred_on < date '1900-01-01'
    or char_length(p_notes) > 500 then raise exception 'Dados da movimentação inválidos.'; end if;
  select * into v_goal from public.goals where id = p_goal_id and user_id = v_user for update;
  if not found then raise exception 'Meta não encontrada.'; end if;
  if exists (select 1 from public.goal_contributions where request_id = p_request_id and user_id = v_user) then return; end if;
  perform 1 from public.accounts where id = p_account_id and user_id = v_user and context = v_goal.context for update;
  if not found then raise exception 'Escolha uma conta do mesmo contexto.'; end if;
  if p_occurred_on < coalesce((select max(occurred_on) from public.goal_contributions where goal_id = p_goal_id), date '1900-01-01') then
    raise exception 'A data deve ser igual ou posterior à última movimentação da meta.';
  end if;
  if p_type = 'contribution' and p_amount_cents > public.wealth_account_balance(p_account_id, v_user) then
    raise exception 'Saldo insuficiente na conta de origem.';
  end if;
  v_balance := v_goal.saved_cents + case when p_type = 'contribution' then p_amount_cents else -p_amount_cents end;
  if v_balance < 0 then raise exception 'A retirada supera o valor reservado na meta.'; end if;
  if v_balance > 99999999999 then raise exception 'O saldo da meta ultrapassa o limite permitido.'; end if;
  update public.goals set saved_cents = v_balance where id = p_goal_id;
  insert into public.goal_contributions(user_id, context, goal_id, account_id, type, amount_cents, balance_after_cents, occurred_on, notes, request_id)
    values(v_user, v_goal.context, p_goal_id, p_account_id, p_type, p_amount_cents, v_balance, p_occurred_on, nullif(btrim(p_notes), ''), p_request_id);
end;
$$;

create function public.wealth_create_investment(
  p_context text, p_name text, p_investment_type text, p_institution text,
  p_started_on date, p_account_id uuid, p_amount_cents bigint, p_request_id uuid
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sessão inválida.'; end if;
  select id into v_id from public.investments where request_id = p_request_id and user_id = v_user;
  if found then return v_id; end if;
  if p_amount_cents is null or p_amount_cents not between 1 and 99999999999 or p_request_id is null
    or p_started_on is null or p_started_on > public.wealth_today() or p_started_on < date '1900-01-01' then
    raise exception 'Informe valor e data válidos para o aporte inicial.';
  end if;
  perform 1 from public.accounts where id = p_account_id and user_id = v_user and context = p_context for update;
  if not found then raise exception 'Escolha uma conta do mesmo contexto.'; end if;
  select id into v_id from public.investments where request_id = p_request_id and user_id = v_user;
  if found then return v_id; end if;
  if p_amount_cents > public.wealth_account_balance(p_account_id, v_user) then raise exception 'Saldo insuficiente na conta de origem.'; end if;
  insert into public.investments(user_id, context, name, investment_type, institution, started_on, current_balance_cents, request_id)
    values (v_user, p_context, btrim(p_name), p_investment_type, btrim(p_institution), p_started_on, p_amount_cents, p_request_id)
    returning id into v_id;
  insert into public.investment_movements(user_id, context, investment_id, account_id, type, amount_cents, balance_after_cents, occurred_on, request_id)
    values(v_user, p_context, v_id, p_account_id, 'contribution', p_amount_cents, p_amount_cents, p_started_on, p_request_id);
  return v_id;
end;
$$;

create function public.wealth_move_investment(
  p_investment_id uuid, p_account_id uuid, p_type text, p_amount_cents bigint,
  p_occurred_on date, p_notes text, p_request_id uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_investment public.investments%rowtype;
  v_user uuid := auth.uid();
  v_balance bigint;
begin
  if v_user is null then raise exception 'Sessão inválida.'; end if;
  if exists (select 1 from public.investment_movements where request_id = p_request_id and user_id = v_user) then return; end if;
  if p_type not in ('contribution', 'withdrawal', 'valuation') or p_type is null or p_amount_cents is null
    or p_amount_cents not between 0 and 99999999999 or (p_type <> 'valuation' and p_amount_cents = 0)
    or p_request_id is null or p_occurred_on is null or p_occurred_on > public.wealth_today()
    or p_occurred_on < date '1900-01-01' or char_length(p_notes) > 500 then raise exception 'Dados da movimentação inválidos.'; end if;
  select * into v_investment from public.investments where id = p_investment_id and user_id = v_user for update;
  if not found then raise exception 'Investimento não encontrado.'; end if;
  if exists (select 1 from public.investment_movements where request_id = p_request_id and user_id = v_user) then return; end if;
  if p_occurred_on < coalesce((select max(occurred_on) from public.investment_movements where investment_id = p_investment_id), v_investment.started_on) then
    raise exception 'A data deve ser igual ou posterior à última movimentação do investimento.';
  end if;
  if p_type <> 'valuation' then
    perform 1 from public.accounts where id = p_account_id and user_id = v_user and context = v_investment.context for update;
    if not found then raise exception 'Escolha uma conta do mesmo contexto.'; end if;
    if p_type = 'contribution' and p_amount_cents > public.wealth_account_balance(p_account_id, v_user) then
      raise exception 'Saldo insuficiente na conta de origem.';
    end if;
  end if;
  v_balance := case when p_type = 'valuation' then p_amount_cents
    when p_type = 'contribution' then v_investment.current_balance_cents + p_amount_cents
    else v_investment.current_balance_cents - p_amount_cents end;
  if v_balance < 0 then raise exception 'O resgate supera o saldo atual informado.'; end if;
  if v_balance > 99999999999 then raise exception 'O saldo ultrapassa o limite permitido.'; end if;
  update public.investments set current_balance_cents = v_balance, updated_at = now() where id = p_investment_id;
  insert into public.investment_movements(user_id, context, investment_id, account_id, type, amount_cents, balance_after_cents, occurred_on, notes, request_id)
    values(v_user, v_investment.context, p_investment_id, case when p_type = 'valuation' then null else p_account_id end,
      p_type, case when p_type = 'valuation' then 0 else p_amount_cents end,
      v_balance, p_occurred_on, nullif(btrim(p_notes), ''), p_request_id);
end;
$$;

create function public.wealth_update_investment(p_id uuid, p_name text, p_investment_type text, p_institution text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sessão inválida.'; end if;
  update public.investments set name = btrim(p_name), investment_type = p_investment_type,
    institution = btrim(p_institution), updated_at = now() where id = p_id and user_id = auth.uid();
  if not found then raise exception 'Investimento não encontrado.'; end if;
end;
$$;

revoke all on function public.wealth_today() from public;
revoke all on function public.wealth_account_balance(uuid, uuid) from public;
revoke all on function public.wealth_move_goal(uuid, uuid, text, bigint, date, text, uuid) from public;
revoke all on function public.wealth_create_investment(text, text, text, text, date, uuid, bigint, uuid) from public;
revoke all on function public.wealth_move_investment(uuid, uuid, text, bigint, date, text, uuid) from public;
revoke all on function public.wealth_update_investment(uuid, text, text, text) from public;
grant execute on function public.wealth_move_goal(uuid, uuid, text, bigint, date, text, uuid) to authenticated;
grant execute on function public.wealth_create_investment(text, text, text, text, date, uuid, bigint, uuid) to authenticated;
grant execute on function public.wealth_move_investment(uuid, uuid, text, bigint, date, text, uuid) to authenticated;
grant execute on function public.wealth_update_investment(uuid, text, text, text) to authenticated;

commit;
