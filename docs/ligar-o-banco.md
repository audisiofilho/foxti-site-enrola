# Ligar o banco de verdade

Sem banco, o site abre em demonstração e guarda tudo no navegador. Para um salão usar, os dados vão
para o Supabase. Os comandos são do PowerShell, dentro da pasta do projeto.

## 1. Criar o projeto

Em [supabase.com](https://supabase.com), crie uma conta e um projeto novo, na região de São Paulo.

## 2. Montar as tabelas

No menu do projeto, abra **SQL Editor**. Copie a migração, cole e clique em **Run**:

```powershell
Get-Content supabase\migrations\20261230120000_agenda.sql -Raw -Encoding utf8 | Set-Clipboard
```

Faça o mesmo com o catálogo de exemplo. Os serviços e a equipe se ajustam depois no painel:

```powershell
Get-Content supabase\seed.sql -Raw -Encoding utf8 | Set-Clipboard
```

Rode cada arquivo uma vez só.

## 3. Dar acesso à equipe

1. Em **Authentication > Users**, clique em **Add user** e crie a conta com e-mail e senha.
2. Em **Authentication > Sign In / Providers**, desligue o cadastro aberto de novas contas.
3. No **SQL Editor**, ponha a conta na equipe, trocando o e-mail:

```sql
insert into public.staff select id from auth.users where email = 'nome@exemplo.com';
```

Ter conta não basta: quem não está em `staff` não lê nada.

## 4. Ligar o site

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Preencha com o endereço do projeto e a chave pública (`anon` ou `publishable`), que ficam nas
configurações de API do Supabase. Essa chave pode aparecer no site. A `service_role` nunca: ela
passa por cima de toda a proteção.

```powershell
npm run dev
```

Marque um horário no site e abra `/painel`: agora ele pede e-mail e senha.

## O que o banco garante

- Dois atendimentos da mesma pessoa não se cruzam (`appointments_never_overlap`).
- Preço e tempo são refeitos no servidor. O que vier do navegador é ignorado.
- Visitante não abre nenhuma tabela da agenda. Só chama as funções de marcar, achar pelo código,
  remarcar, cancelar, entrar na lista e ver pedaços ocupados, sem nome.

## Antes de abrir para o público

O banco não limita quantos pedidos uma pessoa faz. Se aparecer marcação falsa, ponha um captcha ou um
limite por endereço na frente do site. O nome, o endereço e o telefone do salão ficam em
`src/text/salon-info.ts`.
