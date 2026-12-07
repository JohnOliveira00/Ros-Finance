# Rosé Finance

Aplicação Next.js com React, TypeScript, Tailwind CSS e Supabase. O protótipo `naosei.html` permanece preservado como referência.

## Executar localmente

Requer Node.js 22.12 ou superior. As dependências são fixadas no `package-lock.json`.

```sh
npm ci
npm run dev
```

Acesse **http://localhost:3000**. Sem as variáveis do Supabase, a raiz abre `/demo`: uma demonstração identificada, somente para leitura, sem banco ou autenticação. No PowerShell com scripts bloqueados, use `npm.cmd` no lugar de `npm`.

## Páginas disponíveis

| Rota autenticada | Conteúdo |
| --- | --- |
| `/visao-geral` | Indicadores, fluxo financeiro, distribuição por categoria, movimentações recentes, orçamentos, metas e insights calculados. |
| `/transacoes` | Pesquisa, filtros, ordenação, paginação, CSV, cadastro, edição, exclusão e geração de vencimentos recorrentes. |
| `/categorias` | Cadastro e edição de categorias, natureza fixa/variável e acesso aos lançamentos da categoria. |
| `/orcamentos` | Limites mensais por categoria, consumo, alertas e consulta de outros períodos. |
| `/metas` | Metas, aportes, retiradas, carteira manual de investimentos e históricos. |
| `/relatorios` | Filtros de datas, gráficos, maiores gastos, custos do salão, orçamentos, CSV e impressão/PDF. |
| `/configuracoes` | Perfil, fuso horário, recuperação de senha e acesso às contas. |
| `/contas` | Gestão de contas, transferências internas e aportes/retiradas entre os contextos. |

Todas possuem uma versão em `/demo/<rota>`. `/demo` abre a visão geral. A demonstração permite navegar, alternar contextos, filtrar, consultar históricos e exportar. Alterações ficam disponíveis apenas na conta autenticada. Dados fictícios não são inseridos no Supabase.

Os parâmetros `context=personal|salon` e `period=week|month|quarter|year` preservam a seleção durante a navegação. Intervalos personalizados usam `start` e `end` no formato `AAAA-MM-DD`. Contextos inválidos são normalizados; intervalos inválidos mostram uma mensagem e utilizam o período do cabeçalho.

## Conectar os dados reais

1. Copie `.env.example` para `.env.local`.
2. Informe `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_APP_URL`.
3. Execute, nesta ordem, as migrações no SQL Editor do seu projeto Supabase:
   - `supabase/migrations/202611170001_finance.sql`
   - `supabase/migrations/202611170002_wealth.sql`
4. Ative o provedor Email em Authentication. Configure a Site URL para `http://localhost:3000` e autorize as URLs de retorno `/auth/callback`, `/auth/callback?next=/redefinir-senha` e `/auth/confirm` nessa origem.
5. Para confirmação de email com token, o template pode usar `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. Para recuperação, use o mesmo formato com `type=recovery`.
6. Reinicie o servidor e acesse `/cadastro` ou `/entrar`.

Em produção, configure `NEXT_PUBLIC_APP_URL` com a origem HTTPS e atualize as URLs autorizadas no Supabase. Nunca use uma chave `service_role` ou `sb_secret_` nas variáveis públicas. Com Supabase configurado, a raiz encaminha para `/visao-geral`, que exige autenticação. `/demo` continua independente do banco.

## Organização

- `src/app`: rotas App Router e proteção da área autenticada.
- `src/components/layout/authenticated-finance-page.tsx`: valida filtros e carrega dados do usuário pelos serviços existentes.
- `src/components/layout/finance-content.tsx`: composição compartilhada entre páginas reais e demonstração.
- `src/components/dashboard`, `finance`, `wealth`: telas e componentes reutilizáveis.
- `src/services` e `src/actions`: leitura e gravação no Supabase com autenticação.
- `src/lib/finance`: regras financeiras, filtros e exportação.
- `src/lib/demo/data.ts`: fixtures isoladas; indicadores calculados pela mesma função usada nos dados reais.

O saldo das contas é atual; receitas e despesas obedecem ao período selecionado. Pendências não alteram o saldo realizado. Transferências, aportes e retiradas não são classificados como resultado operacional. Orçamentos consideram o mês inteiro. As avaliações da carteira são informadas manualmente. Essas regras permanecem nas funções e migrações existentes.

## Verificações

```sh
npm run typecheck
npm run build
npm run test
npm run lint
npm run test:e2e
```

Os testes de navegação iniciam uma instância isolada em `127.0.0.1:3100`, sem configuração Supabase. No Windows, usam o Microsoft Edge instalado. Para outro navegador, configure `PLAYWRIGHT_BROWSER_CHANNEL=chrome`; em outros sistemas, instale o Chromium do Playwright (`npx playwright install chromium`).

Os testes locais cobrem rotas, navegação, responsividade, filtros, CSV, dados demonstrativos, autenticação auxiliar e contratos TypeScript. Cadastro real, emails, persistência, políticas RLS e movimentações de banco exigem um projeto Supabase configurado para validação integrada. Os testes de demonstração não substituem essa validação.

Para produção, execute `npm run build` e `npm run start`, ou utilize uma hospedagem compatível com Next.js e configure as mesmas variáveis de ambiente. Não use exportação estática: a área autenticada depende de processamento no servidor.
"# Ros-Finance" 
