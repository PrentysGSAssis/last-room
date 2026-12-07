'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  KeyRound,
  LogOut,
  MapPin,
  Radio,
  Swords,
  X,
} from 'lucide-react';
import type { AlunoPublico, ItemGlossario, Passo } from '@/lib/types';
import { obterChavesProgressoDoPasso, passoConcluido } from '@/lib/progresso';
import { useEstadoSincronizado } from '@/lib/supabase-browser';
import { ListaBlocos } from './BlocoRenderer';
import { WidgetDoPasso } from './WidgetsPasso';

const BADGE_POR_TIPO: Record<string, { label: string; cls: string }> = {
  conceito: { label: 'CONCEITO', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  exercicio: { label: 'EXERCÍCIO', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  kahoot: { label: 'KAHOOT', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  war: { label: 'PROMPT WAR', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  encerramento: { label: 'ENCERRAMENTO', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const FERRAMENTAS_LINKS = [
  { nome: 'Gemini (Chat & Gems)', url: 'https://gemini.google.com', desc: 'Eixo 1 — Prompts e Assistentes' },
  { nome: 'ChatGPT', url: 'https://chatgpt.com', desc: 'Comparativo Modelo × Chat (1.2)' },
  { nome: 'Google AI Studio', url: 'https://aistudio.google.com/apikey', desc: 'Gerar Chave de API (2.1)' },
  { nome: 'Make', url: 'https://www.make.com', desc: 'Automação Gatilho -> IA -> Ação (2.3)' },
  { nome: 'n8n Cloud', url: 'https://n8n.io', desc: 'Agente com Ferramentas (2.5)' },
  { nome: 'Kahoot!', url: 'https://kahoot.it', desc: 'Quizzes K1 e K2' },
];

const MATERIAIS_DOWNLOAD = [
  { nome: 'ficha-lanchonete.txt', desc: 'Passo 1.5 — Conhecimento do Atendente' },
  { nome: 'regras-kahoot-assistente.txt', desc: 'Passo 1.5b — Regras do Gerador de Kahoot' },
  { nome: 'texto-aula-exemplo.txt', desc: 'Passo 1.5 — Teste Slides e Kahoot' },
  { nome: 'cardapio-pedidos.csv', desc: 'Passo 2.5 — Planilha do Agente n8n' },
  { nome: 'modelo-formularios.md', desc: 'Passo 2.3 — Campos Forms + Prompts Make' },
];

export function JornadaClient({
  passos,
  glossario,
}: {
  passos: Passo[];
  glossario: ItemGlossario[];
}) {
  const { estado, recarregar } = useEstadoSincronizado(2000);
  const [aluno, setAluno] = useState<AlunoPublico | null>(null);
  const [nomeInput, setNomeInput] = useState('');
  const [erroLogin, setErroLogin] = useState('');
  const [seguindoProfessor, setSeguindoProfessor] = useState(true);
  const [abertos, setAbertos] = useState<Record<string, boolean>>({ '0.1': true });
  const [credenciaisAbertas, setCredenciaisAbertas] = useState(false);
  const [glossarioAberto, setGlossarioAberto] = useState(false);
  const [sessaoVerificada, setSessaoVerificada] = useState(false);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Restaura e valida sessão local contra o servidor (sem recriar aluno expulso)
  useEffect(() => {
    if (!estado) return;

    if (!sessaoVerificada) {
      const idSalvo = localStorage.getItem('imersao_aluno_id');
      if (idSalvo) {
        const existente = estado.alunos.find((a) => a.id === idSalvo);
        if (existente) {
          setAluno(existente);
        } else {
          localStorage.removeItem('imersao_aluno_id');
          localStorage.removeItem('imersao_aluno_nome');
          setErroLogin(
            'Sua sessão foi encerrada pelo professor. Se necessário, entre novamente como um novo participante.'
          );
        }
      }
      setSessaoVerificada(true);
      return;
    }

    if (aluno && !estado.alunos.some((a) => a.id === aluno.id)) {
      localStorage.removeItem('imersao_aluno_id');
      localStorage.removeItem('imersao_aluno_nome');
      setAluno(null);
      setErroLogin(
        'Sua sessão foi encerrada pelo professor. Se necessário, entre novamente como um novo participante.'
      );
    }
  }, [estado, sessaoVerificada, aluno]);

  // Mantém aluno sincronizado com dados vindos do servidor
  const alunoAtual = useMemo(() => {
    if (!aluno) return null;
    return estado?.alunos.find((a) => a.id === aluno.id) ?? aluno;
  }, [aluno, estado]);

  const passoProfessor = estado?.sessao.passo_atual ?? '0.1';

  // Quando o professor muda o slide e "Seguir o professor" está ativo, expande e rola até o bloco
  useEffect(() => {
    if (!seguindoProfessor) return;
    setAbertos((prev) => ({ ...prev, [passoProfessor]: true }));
    const el = cardRefs.current[passoProfessor];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [passoProfessor, seguindoProfessor]);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroLogin('');
    try {
      const res = await fetch('/api/alunos/entrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nomeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErroLogin(data.error || 'Erro ao entrar.');
        return;
      }
      localStorage.setItem('imersao_aluno_id', data.aluno.id);
      localStorage.setItem('imersao_aluno_nome', data.aluno.nome);
      setSessaoVerificada(true);
      setAluno(data.aluno);
      recarregar();
    } catch {
      setErroLogin('Erro de conexão com o servidor.');
    }
  };

  const sair = () => {
    localStorage.removeItem('imersao_aluno_nome');
    localStorage.removeItem('imersao_aluno_id');
    setAluno(null);
    setErroLogin('');
  };

  const alternarProgresso = async (chave: string, marcado: boolean) => {
    if (!alunoAtual) return;
    // Otimista
    setAluno((prev) =>
      prev ? { ...prev, progresso: { ...prev.progresso, [chave]: marcado } } : prev
    );
    await fetch('/api/alunos/progresso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alunoId: alunoAtual.id, chave, marcado }),
    });
    recarregar();
  };

  const progresso = alunoAtual?.progresso ?? {};
  const todasChaves = useMemo(() => passos.flatMap(obterChavesProgressoDoPasso), [passos]);
  const totalConcluidos = todasChaves.filter((k) => progresso[k]).length;
  const pct = todasChaves.length ? Math.round((totalConcluidos / todasChaves.length) * 100) : 0;

  if (!alunoAtual) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="text-xs font-bold tracking-wider text-blue-600 uppercase">
            Imersão IA · Do Prompt ao Agente
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Entrar na Jornada</h1>
          <p className="mt-2 text-sm text-slate-600">
            Digite seu nome completo ou como quer aparecer no painel da turma e na Prompt War.
          </p>
          <form onSubmit={entrar} className="mt-5 space-y-3">
            <input
              type="text"
              value={nomeInput}
              onChange={(e) => setNomeInput(e.target.value)}
              placeholder="Seu nome (ex.: Maria Clara)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              autoFocus
            />
            {erroLogin && <p className="text-xs font-medium text-red-600">{erroLogin}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Entrar na Plataforma
            </button>
          </form>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <Link href="/slides" className="hover:text-blue-600 hover:underline">
              Abrir Slides (Projetor)
            </Link>
            <Link href="/professor" className="hover:text-blue-600 hover:underline">
              Painel do Professor
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Cabeçalho estilo 42 */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Workshop de Inteligência Artificial para produtividade
            </h1>
            <p className="mt-0.5 text-sm font-medium text-slate-600">
              Guia da imersão - do prompt ao agente
            </p>
            <p className="mt-2 font-mono text-xs text-slate-500">
              EEPSAS · TDS · Olá, <span className="font-semibold text-slate-800">{alunoAtual.nome}</span>
              {' · '}
              <button
                type="button"
                onClick={sair}
                className="underline hover:text-blue-600"
              >
                trocar nome
              </button>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-2xs">
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-1 text-center text-xs font-medium text-slate-600">
                {totalConcluidos}/{todasChaves.length} atividades
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSeguindoProfessor((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                seguindoProfessor
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title="Quando ativo, rola automaticamente para o slide atual do professor"
            >
              <Radio className={`h-3.5 w-3.5 ${seguindoProfessor ? 'animate-pulse text-blue-600' : ''}`} />
              <span>Passo ao vivo: {passoProfessor}</span>
            </button>

            <button
              type="button"
              onClick={() => setGlossarioAberto(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Glossário</span>
            </button>

            <button
              type="button"
              onClick={sair}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              title="Sair da conta atual"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </header>

        {/* Faixa Suas credenciais e acessos */}
        <div className="mt-5 overflow-hidden rounded-xl border border-amber-300/80 bg-amber-50/90">
          <button
            type="button"
            onClick={() => setCredenciaisAbertas((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-amber-900"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-700" />
              <span>Suas credenciais de acesso &amp; materiais para download</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 px-1.5 text-[11px] font-bold text-white">
                {FERRAMENTAS_LINKS.length + MATERIAIS_DOWNLOAD.length}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-amber-800">
              {credenciaisAbertas ? 'ocultar' : 'ver'}
              <ChevronDown className={`h-4 w-4 transition ${credenciaisAbertas ? 'rotate-180' : ''}`} />
            </span>
          </button>

          {credenciaisAbertas && (
            <div className="grid gap-4 border-t border-amber-200 bg-white/80 p-4 md:grid-cols-2">
              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  Ferramentas da Imersão
                </div>
                <div className="space-y-1.5">
                  {FERRAMENTAS_LINKS.map((f) => (
                    <a
                      key={f.nome}
                      href={f.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs hover:border-blue-300"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{f.nome}</div>
                        <div className="text-[11px] text-slate-500">{f.desc}</div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  Materiais da Lanchonete e Reforços
                </div>
                <div className="space-y-1.5">
                  {MATERIAIS_DOWNLOAD.map((m) => (
                    <a
                      key={m.nome}
                      href={`/materiais/${m.nome}`}
                      download
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs hover:border-emerald-300"
                    >
                      <div>
                        <div className="font-mono font-semibold text-slate-900">{m.nome}</div>
                        <div className="text-[11px] text-slate-500">{m.desc}</div>
                      </div>
                      <Download className="h-3.5 w-3.5 text-emerald-600" />
                    </a>
                  ))}
                  <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                    <div>
                      <div className="font-semibold text-rose-900">Arena Prompt War</div>
                      <div className="text-[11px] text-rose-700">
                        Chave Gemini: {alunoAtual.tem_chave ? 'Validada no servidor' : 'Cadastre no passo 2.1'}
                      </div>
                    </div>
                    <Link
                      href="/war"
                      className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Abrir War
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Trilha lateral + Cards */}
        <div className="mt-6 flex min-w-0 gap-6">
          {/* Stepper lateral */}
          <aside className="hidden w-48 shrink-0 flex-col sm:flex lg:w-56">
            {passos.map((p, idx) => {
              const done = passoConcluido(p, progresso);
              const ativo = p.codigo === passoProfessor;
              return (
                <div key={p.codigo} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => {
                      setAbertos((prev) => ({ ...prev, [p.codigo]: true }));
                      cardRefs.current[p.codigo]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="group flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-white/80"
                    title={`${p.codigo} — ${p.titulo}: ${p.subtitulo}`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition ${
                        done
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : ativo
                          ? 'border-blue-600 bg-blue-600 text-white ring-4 ring-blue-100'
                          : 'border-slate-300 bg-white text-slate-500 group-hover:border-blue-400'
                      }`}
                    >
                      {p.codigo}
                    </span>
                    <span
                      className={`line-clamp-2 min-w-0 flex-1 text-xs leading-tight font-semibold transition ${
                        done
                          ? 'text-emerald-700'
                          : ativo
                          ? 'text-blue-700'
                          : 'text-slate-600 group-hover:text-slate-900'
                      }`}
                    >
                      {p.titulo}
                    </span>
                  </button>
                  {idx < passos.length - 1 && <div className="ml-[23px] h-4 w-px bg-slate-200" />}
                </div>
              );
            })}
          </aside>

          {/* Cards dos passos */}
          <main className="min-w-0 flex-1 space-y-4">
            {passos.map((p) => {
              const aberto = Boolean(abertos[p.codigo]);
              const done = passoConcluido(p, progresso);
              const ativo = p.codigo === passoProfessor;
              const badge = BADGE_POR_TIPO[p.tipo] ?? BADGE_POR_TIPO.conceito;
              const fioKey = `${p.codigo}:fio`;

              return (
                <div
                  key={p.codigo}
                  ref={(el) => {
                    cardRefs.current[p.codigo] = el;
                  }}
                  className={`scroll-mt-4 overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                    done
                      ? 'border-slate-200 border-l-4 border-l-emerald-500'
                      : ativo
                      ? 'border-blue-300 border-l-4 border-l-blue-600 shadow-sm'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Cabeçalho clicável do acordeão */}
                  <button
                    type="button"
                    onClick={() => setAbertos((prev) => ({ ...prev, [p.codigo]: !aberto }))}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : ativo
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.codigo}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500 uppercase">
                            <MapPin className="h-3 w-3" />
                            {p.ferramentas.join(' · ')}
                          </span>
                          {ativo && (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              AGORA NO PROJETOR
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
                          {p.titulo}
                        </h2>
                        <p className="text-xs text-slate-500">{p.subtitulo}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-slate-400">
                      {done && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                      <ChevronDown className={`h-5 w-5 transition ${aberto ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  {aberto && (
                    <div className="min-w-0 border-t border-slate-100 px-5 py-5">
                      {/* Entregável do bloco */}
                      <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-200 border-l-4 border-l-blue-600 bg-blue-50/50 px-4 py-3">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                          ◎
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
                            Entregável do bloco
                          </div>
                          <div className="text-sm font-medium text-slate-900">{p.entregavel}</div>
                        </div>
                      </div>

                      {/* Conceito didático */}
                      <ListaBlocos blocos={p.conceitoBlocos} />

                      {/* Widget interativo do passo (se houver, exceto chat-llm que vai após os testes) */}
                      {p.widget !== 'chat-llm' && (
                        <WidgetDoPasso
                          widget={p.widget}
                          alunoId={alunoAtual.id}
                          temChave={alunoAtual.tem_chave}
                          onChaveSalva={recarregar}
                        />
                      )}

                      {/* 1º Fio Condutor (Prática Guiada) */}
                      <div className="mt-6 min-w-0 rounded-xl border border-orange-200 bg-orange-50/40 p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-orange-800 uppercase">
                            <ChevronRight className="h-4 w-4 text-orange-600" />
                            1º Prática Guiada — Fio Condutor (Lanchonete)
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800">
                            <input
                              type="checkbox"
                              checked={Boolean(progresso[fioKey])}
                              onChange={(e) => alternarProgresso(fioKey, e.target.checked)}
                              className="h-4 w-4 accent-orange-600"
                            />
                            <span>Concluí o fio condutor</span>
                          </label>
                        </div>
                        <ListaBlocos blocos={p.fioBlocos} />
                      </div>

                      {/* 2º Atividade de Reforço (Autônoma) */}
                      <div className="mt-4 min-w-0 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                        <div className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                          2º Atividade de Reforço — Prática Autônoma
                        </div>
                        {p.reforcoItens.map((item) => {
                          const rKey = `${p.codigo}:${item.id}`;
                          return (
                            <div key={item.id} className="min-w-0 rounded-lg border border-emerald-200/80 bg-white p-3.5">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900">{item.titulo}</h3>
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(progresso[rKey])}
                                    onChange={(e) => alternarProgresso(rKey, e.target.checked)}
                                    className="h-4 w-4 accent-emerald-600"
                                  />
                                  <span>Concluído</span>
                                </label>
                              </div>
                              <ListaBlocos blocos={item.blocos} />
                            </div>
                          );
                        })}
                      </div>

                      {/* Chat do Modelo Puro logo após Prática Guiada + Reforço */}
                      {p.widget === 'chat-llm' && (
                        <WidgetDoPasso
                          widget={p.widget}
                          alunoId={alunoAtual.id}
                          temChave={alunoAtual.tem_chave}
                          onChaveSalva={recarregar}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </main>
        </div>
      </div>

      {/* Modal Glossário */}
      {glossarioAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Glossário da Imersão</h2>
              <button
                type="button"
                onClick={() => setGlossarioAberto(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {glossario.map((item) => (
                <div key={item.termo} className="py-3">
                  <div className="text-sm font-bold text-blue-700">{item.termo}</div>
                  <p className="mt-0.5 text-sm text-slate-600">{item.definicao}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
