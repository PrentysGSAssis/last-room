# Guia de Deploy Atualizado — Supabase + Vercel (2026)

Este guia foi atualizado para os **nomes atuais** do painel do Supabase e da Vercel e adaptado para o seu projeto **`imersaoIa`** no repositório **`PrentysGSAssis/last-room`**.

---

## O que mudou recentemente (e costuma confundir)

1. **No Supabase:**
   - O antigo menu *Settings → API* agora fica em **Project Settings → API Keys** (e os dados básicos também aparecem no botão **Connect** no topo).
   - `anon public` agora se chama **Publishable key** (começa com `sb_publishable_...`).
   - `service_role` agora se chama **Secret key** (começa com `sb_secret_...`, criada clicando em **+ New secret key**). *(As antigas JWT ainda existem na aba "Legacy anon, service_role API keys", mas o formato novo é o recomendado.)*
   - O código deste projeto aceita **tanto os nomes novos** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_SECRET_KEY`) **quanto os legados** (`NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`).
2. **Na Vercel:**
   - Ao adicionar uma variável de ambiente, o antigo checkbox *Sensitive* virou o seletor **Type: `Config` vs `Secret`**.
   - Variáveis que começam com **`NEXT_PUBLIC_`** são enviadas ao navegador, portanto **DEVEM ser do tipo `Config`** (a Vercel recusa salvá-las como `Secret`).
   - Chaves privadas de servidor (`SUPABASE_SECRET_KEY`, `PROFESSOR_SENHA`, `GEMINI_API_KEY_PROFESSOR`) devem ser do tipo **`Secret`**.
3. **Estrutura do repositório `last-room`:**
   - Como o Next.js está dentro da pasta `imersao-ia/` (e não na raiz do Git), é obrigatório informar **`Root Directory = imersao-ia`** na Vercel.

---

## Parte 1 — Status do seu Supabase (`imersaoIa`)

Já verificado diretamente no seu projeto (`tgexzkjyzforczknwrtx`):
- Banco Postgres ativo e saudável;
- Todas as 6 tabelas (`sessao`, `alunos`, `chaves`, `war_defesas`, `war_mensagens`, `war_quebras`) já criadas;
- Políticas de RLS e **Supabase Realtime** (`sessao` e `alunos`) já configurados;
- Aviso de segurança (`rls_auto_enable`) já corrigido;
- URL (`https://tgexzkjyzforczknwrtx.supabase.co`) e Publishable Key já preenchidas no seu arquivo local `imersao-ia/.env.local`.

### O único passo que falta no Supabase (pegar sua `SUPABASE_SECRET_KEY`):
1. Abra diretamente: [API Keys do projeto imersaoIa](https://supabase.com/dashboard/project/tgexzkjyzforczknwrtx/settings/api-keys).
2. Na seção **Secret keys**, clique em **+ New secret key**.
3. Dê um nome (ex.: `vercel-prod`) e confirme.
4. Copie a chave que começa com **`sb_secret_...`** (por segurança, ela só é exibida na criação).
5. Cole essa chave em `SUPABASE_SECRET_KEY=` no arquivo `imersao-ia/.env.local` (para testar local) e guarde para colocar na Vercel na Parte 3.

---

## Parte 2 — Gerar a Chave Reserva do Professor (Google AI Studio)

1. Acesse [aistudio.google.com/apikey](https://aistudio.google.com/apikey) com sua conta Google.
2. Clique em **Create API key** em um projeto novo.
3. Copie a chave (`AIza...`) → ela será `GEMINI_API_KEY_PROFESSOR` (usada automaticamente na Prompt War se a chave de algum aluno atingir cota 429).

---

## Parte 3 — Enviar alterações para o GitHub e Publicar na Vercel

### 3.1 Subir as atualizações do repositório (`D:\repositorios\last-room`)
```powershell
cd D:\repositorios\last-room
git add .
git commit -m "Suporte a Publishable/Secret keys do Supabase e ajuste de deploy"
git push
```
> Confirme antes que `.env.local` **não** aparece no `git status` (ele já está no `.gitignore`).

### 3.2 Configurar o Projeto na Vercel
1. Acesse [vercel.com/new](https://vercel.com/new) e importe **`PrentysGSAssis/last-room`**.
2. **PASSO OBRIGATÓRIO — Root Directory:**
   - Antes de clicar em Deploy, clique em **Edit** ao lado de **Root Directory** e selecione **`imersao-ia`**.
   - *(Se você já importou o projeto antes sem isso, entre no projeto na Vercel → **Settings → Build and Deployment → Root Directory** → defina **`imersao-ia`** e salve.)*
   - Confirme que **Framework Preset** ficou como **Next.js**.
3. **Cadastrar as Environment Variables:**
   Em **Environment Variables** (marque *Production* e *Preview*), adicione exatamente estas 5 variáveis:

| Nome (`Key`) | Tipo (`Type`) | Valor |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Config** | `https://tgexzkjyzforczknwrtx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Config** | `sb_publishable_qSTuoTZC7HP4AcN3kGpN1g_TSERXJgF` |
| `SUPABASE_SECRET_KEY` | **Secret** | Sua chave `sb_secret_...` copiada na Parte 1 |
| `PROFESSOR_SENHA` | **Secret** | Senha escolhida por você (ex.: `42eepsas2026`) |
| `GEMINI_API_KEY_PROFESSOR` | **Secret** | Sua chave `AIza...` do Google AI Studio |

4. Clique em **Deploy** (ou em **Deployments → Redeploy** se já tiver criado o projeto antes).

---

## Parte 4 — Validação Pós-Deploy (5 minutos)

1. Abra `https://SEU-APP.vercel.app/` em uma aba anônima e entre com um nome de teste.
2. Abra `https://SEU-APP.vercel.app/professor` em outra aba e entre com sua `PROFESSOR_SENHA`.
3. Confirme que no topo do `/professor` aparece: **`Banco: Supabase (Realtime ativo)`** (se aparecer `JSON local`, faltou `SUPABASE_SECRET_KEY` ou faltou fazer **Redeploy** após salvar as variáveis).
4. Mude o passo atual para `1.4` no `/professor` e confira na aba anônima que `/jornada` rolou sozinha para `1.4`.
5. Teste entrar na `/war`, iniciar a Preparação da Rodada 1 e enviar uma defesa para confirmar que a resposta do `gemma-3-1b-it` voltou sem erro.
6. Ao terminar o teste, clique em **Resetar War** no `/professor` (e, se quiser limpar o nome de teste, apague a linha na tabela `alunos` do Table Editor no Supabase).
