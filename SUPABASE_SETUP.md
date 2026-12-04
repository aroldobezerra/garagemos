# 📋 Guia de Configuração do Supabase - Oficina

Este guia o levará passo a passo para configurar o Supabase e sincronizar dados entre desktop e mobile.

---

## Passo 1: Criar o projeto no Supabase

1. Acesse [https://supabase.com](https://supabase.com) e faça login
2. Clique em **"New Project"**
3. Preencha:
   - **Project name**: `garagem-os` (ou o nome que preferir)
   - **Database Password**: crie uma senha forte (anote-a, você precisará depois)
   - **Region**: selecione `South America (São Paulo)` para menor latência
4. Clique em **"Create project"**
5. Aguarde a instalação (pode levar 1-2 minutos)

---

## Passo 2: Obter as chaves de API

1. No painel do Supabase, vá em **Settings** → **API** (menu esquerdo, ícone de engrenagem → API)
2. Na seção **Project API keys**, você verá:
   - **anon public** → preencha no `NEXT_PUBLIC_SUPABASE_ANON_KEY` (chave começa com `eyJ...`)
   - **service_role secret** → preencha no `SUPABASE_SERVICE_ROLE_KEY` (chave começa com `eyJ...`)

> ⚠️ **Se a service_role secret não estiver visível:**
> Procure por um botão **"Reveal secret"** ao lado da chave service_role. Clique nele para exibir o valor completo. Essa chave é usada apenas pelo servidor (Next.js API routes) para operações administrativas como criar organização e membro durante o onboarding.

3. Anote o **Project URL** → preencha no `NEXT_PUBLIC_SUPABASE_URL` (ex: `https://kylxelgnbjkpqjqeyvnn.supabase.co`)

---

> 💡 **Seu projeto já está configurado:** Sua URL é `https://kylxelgnbjkpqjqeyvnn.supabase.co` e a DATABASE URL já está preenchida no `.env`. Falta apenas a `SUPABASE_SERVICE_ROLE_KEY`.

---

## Passo 3: Executar as migrações SQL

1. No painel do Supabase, vá em **SQL Editor** (menu esquerdo)
2. Clique em **"New query"**
3. Copie e cole todo o conteúdo do arquivo:
   `supabase/migrations/0001_schema.sql`
4. Clique em **"Run"** (botão no canto superior direito)
5. Repita para cada arquivo de migração, em ordem:
   - `0001_schema.sql`
   - `0002_backend_functions.sql`
   - `0003_admin_profile.sql`
   - `0004_member_module_access.sql`
   - `0005_sales_links.sql`
   - `0006_roles_and_platform.sql`
   - `0007_must_change_password.sql`
   - `0008_product_barcode.sql`
   - `0009_fix_access_token_hook_and_rls.sql`
   - `0010_suppliers_fields.sql`
   - `0011_team_admin_hardening.sql`
   - `0012_platform_admin_hardening.sql`

> **Dica:** Você pode concatenar todos os arquivos em um único bloco e executar de uma vez.

> ⚠️ A `0011_team_admin_hardening.sql` restringe a escrita em `organization_members` somente ao dono da oficina e cria a função `is_org_owner`. Depois de aplicá-la, confirme que o dono consegue criar/editar membros e que um membro comum não consegue promover a si mesmo nem limpar a obrigatoriedade de troca de senha.

> ⚠️ A `0012_platform_admin_hardening.sql` cria `platform_audit_logs` e restringe grants de `UPDATE` em `profiles`. Confirme que a edição de nome/e-mail pela equipe continua funcionando (ela usa service role).

> ⚠️ Para usar o painel da plataforma, configure `PLATFORM_ADMIN_EMAILS` com os e-mails dos administradores, separados por vírgula, no `.env` local e nas Environment Variables da Vercel. Sem isso, o painel fica inacessível (o build avisa em produção).

---

## Passo 4: Executar o seed (dados iniciais)

Opcional, mas recomendado para testar rapidamente:

1. No **SQL Editor**, abra um novo query
2. Cole o conteúdo de `supabase/seed.sql`
3. Clique em **"Run"**

Isso populará o banco com dados de demonstração (clientes, veículos, produtos, ordens de serviço, etc.).

---

## Passo 5: Configurar o bucket de Storage (para fotos)

O sistema armazena fotos de ordens de serviço no Storage do Supabase:

1. No painel do Supabase, vá em **Storage** (menu esquerdo)
2. Clique em **"New bucket"**
   - **Name**: `atendimento`
   - **Public bucket**: ❌ Não marque (manter privado)
3. Clique em **"Create bucket"**

---

## Passo 6: Configurar as variáveis de ambiente

Abra o arquivo `C:\Users\Aroldo Bezerra\Desktop\Sistemas\Oficina\.env` e preencha com os valores obtidos no Passo 2:

```env
# Liga as telas à API real
NEXT_PUBLIC_USE_API=true

# URL publica do app (sem barra final)
NEXT_PUBLIC_SITE_URL=http://localhost:3102

# Supabase - preencha com os valores do Passo 2
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Banco de dados (string de conexão direta, opcional para o frontend)
DATABASE_URL=postgresql://postgres:SUA_SENHA@db.seu-projeto.supabase.co:5432/postgres
DATABASE_SSL=require
```

**Onde encontrar a `DATABASE_URL`:**
- No Supabase, vá em **Settings** → **Database**
- Anote a **Connection string** (URI)
- Substitua `[YOUR-PASSWORD]` pela senha que você criou no Passo 1

---

## Passo 6.1: Configurar recuperação de senha

O fluxo usa o endpoint `/auth/confirm` para trocar o código do Supabase por uma sessão e liberar a página `/redefinir-senha`.

1. No Supabase, vá em **Authentication** → **URL Configuration**:
   - **Site URL**: `https://garagemos.vercel.app`
   - **Redirect URLs**:
     - `https://garagemos.vercel.app/auth/confirm`
     - `http://localhost:3102/auth/confirm`
     - `http://localhost:3000/auth/confirm`
2. Em **Authentication** → **Emails** → **Reset Password**, use um link com `TokenHash`:
   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}">Redefinir senha</a>
   ```
   O app também aceita o template padrão com `{{ .ConfirmationURL }}`, que gera um link com `code`. Nesse caso, o link só funciona no mesmo navegador em que a recuperação foi solicitada.
3. **Restrição do plano Free (a partir de 03/06/2026):** projetos novos usando o SMTP padrão do Supabase não podem editar os templates de e-mail. O editor fica somente leitura. Para liberar, configure um **SMTP próprio** em **Authentication** → **Emails** → **SMTP Settings** ou use um plano pago. Sem SMTP próprio, mantenha o template padrão e abra o link no mesmo navegador da solicitação.
   - O SMTP padrão também envia somente para membros da equipe do projeto e tem limite baixo (cerca de 2 e-mails por hora).
   - Exemplo com Resend: host `smtp.resend.com`, porta `465`, usuário `resend`, senha = API key, remetente de um domínio verificado.
4. Para produção, use um **SMTP próprio** e um domínio verificado. O serviço padrão do Supabase não serve para uso real.

> O cookie de recuperação usa `RECOVERY_COOKIE_SECRET` quando configurado. Se ficar vazio, o sistema usa `ORDER_LINK_SECRET` como fallback.

---

## Passo 7: Reiniciar o servidor de desenvolvimento

No terminal, pare o servidor (Ctrl+C) e reinicie:

```bash
# Opção A: usando npm
npm run dev -- -p 3102

# Opção B: usando o script dev-fast
node scripts/dev-fast.mjs -p 3102
```

---

## Passo 8: Verificar se está funcionando

1. Abra o navegador em `http://localhost:3102`
2. Faça login ou crie uma conta (onboarding)
3. Navegue pelas telas (Orçamentos, Clientes, etc.)
4. Abra o mesmo endereço em um celular (pelo navegador ou pelo túnel Cloudflare)
5. Verifique que os dados aparecem em ambos os dispositivos

---

## Solução de problemas

| Problema | Solução |
|----------|---------|
| Erro 401/403 nas chamadas de API | Verifique se `NEXT_PUBLIC_USE_API=true` está no `.env` |
| Dados não aparecem após criar | Execute o seed.sql ou crie os dados via interface |
| Erro de CORS | O Supabase já permite localhost por padrão; se usar domínio customizado, adicione em Settings → API → Additional Origins |
| Fotos não carregam | Verifique se o bucket `atendimento` foi criado no Storage |

---

## Estrutura das tabelas criadas

As migrações criam as seguintes tabelas principais:

- **organizations** - oficinas/organizações
- **organization_members** - membros da equipe
- **clients** - clientes
- **vehicles** - veículos
- **service_orders** - ordens de serviço
- **simple_budgets** - orçamentos
- **products** - produtos do catálogo
- **service_catalog** - serviços do catálogo
- **cash_registers** - caixas
- **sales** - vendas do PDV
- **appointments** - agendamentos
- E muitas outras (notificações, pagamentos, peças, checklist, etc.)

Todas as tabelas têm Row Level Security (RLS) habilitado, garantindo que cada usuário só veja dados da sua própria organização.

---

**Suporte:** Se encontrar algum erro durante a configuração, verifique o console do navegador (F12) e os logs do terminal do Next.js.