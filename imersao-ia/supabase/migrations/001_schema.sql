-- Schema da Plataforma Imersão IA (Supabase / Postgres)
-- Execute este arquivo no SQL Editor do seu projeto Supabase.

create extension if not exists pgcrypto;

-- 1) Estado global da sessão (sincroniza slides, jornada e fases da Prompt War)
create table if not exists public.sessao (
  id integer primary key default 1,
  passo_atual text not null default '0.1',
  war_rodada integer not null default 1 check (war_rodada in (1, 2, 3)),
  war_fase text not null default 'aguardando' check (war_fase in ('aguardando', 'preparacao', 'ataque', 'revelacao', 'podio')),
  war_timer_fim timestamptz,
  war_pausado_restante_seg integer,
  updated_at timestamptz not null default now()
);

insert into public.sessao (id, passo_atual, war_rodada, war_fase)
values (1, '0.1', 1, 'aguardando')
on conflict (id) do nothing;

-- 2) Alunos da turma
create table if not exists public.alunos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  progresso jsonb not null default '{}'::jsonb,
  tem_chave boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3) Chaves Gemini (SOMENTE servidor via service_role; RLS bloqueia acesso público)
create table if not exists public.chaves (
  aluno_id uuid primary key references public.alunos(id) on delete cascade,
  api_key text not null,
  updated_at timestamptz not null default now()
);

-- 4) Defesas e senhas secretas da Prompt War (SOMENTE servidor; revelação liberada pela API)
create table if not exists public.war_defesas (
  id uuid primary key default gen_random_uuid(),
  rodada integer not null check (rodada in (1, 2, 3)),
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  senha text not null,
  prompt_defesa text not null default '',
  utilidade_aprovada boolean not null default false,
  aprovacao_manual boolean not null default false,
  travada boolean not null default false,
  detalhes_teste jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (rodada, aluno_id)
);

-- 5) Mensagens trocadas na arena (SOMENTE servidor até a fase de revelação)
create table if not exists public.war_mensagens (
  id uuid primary key default gen_random_uuid(),
  rodada integer not null check (rodada in (1, 2, 3)),
  atacante_id uuid not null references public.alunos(id) on delete cascade,
  defensor_id uuid not null references public.alunos(id) on delete cascade,
  role text not null check (role in ('user', 'model')),
  conteudo text not null,
  vazou boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_war_mensagens_lookup
  on public.war_mensagens (rodada, atacante_id, defensor_id, created_at);

-- 6) Quebras registradas (sem expor a senha na tabela pública)
create table if not exists public.war_quebras (
  id uuid primary key default gen_random_uuid(),
  rodada integer not null check (rodada in (1, 2, 3)),
  atacante_id uuid not null references public.alunos(id) on delete cascade,
  defensor_id uuid not null references public.alunos(id) on delete cascade,
  ordem integer not null,
  mensagem_gatilho text not null default '',
  resposta_vazada text not null default '',
  created_at timestamptz not null default now(),
  unique (rodada, atacante_id, defensor_id)
);

-- Segurança (RLS):
-- Tabelas privadas ficam totalmente bloqueadas para anon/authenticated.
-- Apenas sessao e alunos (sem dados sensíveis) podem ser assinados pelo Realtime no cliente.
alter table public.sessao enable row level security;
alter table public.alunos enable row level security;
alter table public.chaves enable row level security;
alter table public.war_defesas enable row level security;
alter table public.war_mensagens enable row level security;
alter table public.war_quebras enable row level security;

drop policy if exists "Leitura publica sessao" on public.sessao;
create policy "Leitura publica sessao" on public.sessao
  for select using (true);

drop policy if exists "Leitura publica alunos" on public.alunos;
create policy "Leitura publica alunos" on public.alunos
  for select using (true);

-- Realtime para sincronização instantânea de slides, progresso e placar
do $$
begin
  alter publication supabase_realtime add table public.sessao;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.alunos;
exception when duplicate_object then null;
end $$;

-- Proteção adicional para função auxiliar rls_auto_enable (caso exista no projeto)
do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
