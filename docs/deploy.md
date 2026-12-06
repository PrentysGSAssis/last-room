# Guia de Deploy Passo a Passo (Supabase + Vercel)

Com este guia, você coloca a plataforma no ar gratuitamente em cerca de 15 minutos, usando apenas o navegador (ou `npx vercel`).

---

## Parte 1 — Criar o Banco e Realtime no Supabase (Grátis)

1. Acesse [supabase.com](https://supabase.com), faça login e clique em **New project**.
2. Escolha sua organização, dê o nome `imersao-ia`, defina uma senha forte para o banco, escolha a região **South America (São Paulo)** e clique em **Create new project** (aguarde ~2 minutos).
3. No menu lateral esquerdo, clique em **SQL Editor** → **New query**.
4. Abra o arquivo `imersao-ia/supabase/migrations/001_schema.sql`, copie **todo o conteúdo**, cole no SQL Editor e clique em **Run**.
   - Deve retornar `Success. No rows returned`.
5. No menu lateral, vá em **Project Settings** (engrenagem) → **API** e anote estes 3 valores:
   - `Project URL` → será `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → será `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key (clique em *Reveal*) → será `SUPABASE_SERVICE_ROLE_KEY`

> **Nunca** compartilhe a `service_role` com ninguém nem cole no navegador. Ela fica só nas variáveis de servidor da Vercel.

---

## Parte 2 — Gerar a Chave Reserva do Professor (Google AI Studio)

1. Acesse [aistudio.google.com/apikey](https://aistudio.google.com/apikey) com sua conta Google.
2. Clique em **Create API key** em um novo projeto.
3. Copie a chave (`AIza...`) → será `GEMINI_API_KEY_PROFESSOR`.

---

## Parte 3 — Publicar na Vercel (Grátis)

Você pode publicar pelo GitHub ou direto pelo terminal:

### Opção A — Pelo GitHub (recomendada)
1. Suba a pasta `imersao-ia/` para um repositório privado no seu GitHub (confira que `.env.local` e `.local-data/` não subiram — já estão no `.gitignore`).
2. Acesse [vercel.com](https://vercel.com) → **Add New... → Project** → importe o repositório.
3. Em **Environment Variables**, cadastre as 5 variáveis abaixo (para *Production* e *Preview*):

| Nome da Variável | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave `anon public` do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role` do Supabase |
| `PROFESSOR_SENHA` | Escolha sua senha (ex.: `42eepsas2026`) |
| `GEMINI_API_KEY_PROFESSOR` | Sua chave do Google AI Studio (`AIza...`) |

4. Clique em **Deploy** e aguarde cerca de 1 minuto.

### Opção B — Direto pela linha de comando (sem GitHub)
Dentro da pasta `imersao-ia`:
```powershell
npx vercel login
npx vercel
```
Depois, adicione as 5 variáveis no painel da Vercel (Settings → Environment Variables) e rode:
```powershell
npx vercel --prod
```

---

## Parte 4 — Validação Pós-Deploy (5 minutos)

1. Abra `https://SEU-APP.vercel.app/` em uma aba anônima e entre com um nome de teste.
2. Abra `https://SEU-APP.vercel.app/professor` em outra aba e entre com `PROFESSOR_SENHA`.
3. Confirme que no topo do `/professor` aparece: `Banco: Supabase (Realtime ativo)`.
4. Mude o passo atual para `1.4` no `/professor` e confira na aba anônima que `/jornada` rolou automaticamente para `1.4`.
5. Teste entrar na `/war`, iniciar Preparação da R1 e validar 1 defesa para confirmar que a chamada ao `gemma-3-1b-it` respondeu sem erro.
6. Ao terminar o teste, clique em **Resetar War** no `/professor` (e, se quiser limpar o nome de teste, apague a linha na tabela `alunos` do Table Editor no Supabase).
