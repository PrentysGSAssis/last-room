'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpenCheck,
  CheckCircle2,
  KeyRound,
  LogOut,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Swords,
  Trophy,
  UserX,
} from 'lucide-react';
import type { Passo, WarDefesaRecord, WarRodada } from '@/lib/types';
import { obterChavesProgressoDoPasso } from '@/lib/progresso';
import { useEstadoSincronizado } from '@/lib/supabase-browser';
import { MODELOS_WAR } from '@/lib/war';

export function ProfessorClient({ passos }: { passos: Passo[] }) {
  const { estado, recarregar } = useEstadoSincronizado(2000);
  const [senha, setSenha] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [erroAuth, setErroAuth] = useState('');
  const [defesas, setDefesas] = useState<WarDefesaRecord[]>([]);
  const [feedback, setFeedback] = useState('');

  const chamarAcao = useCallback(
    async (payload: Record<string, any>, senhaOverride?: string) => {
      const s = senhaOverride ?? senha;
      const res = await fetch('/api/professor/acao', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-professor-senha': s,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao executar ação');
      return data;
    },
    [senha]
  );

  const atualizarDefesasProf = useCallback(
    async (s?: string) => {
      try {
        const data = await chamarAcao({ acao: 'verificar' }, s);
        setDefesas(data.defesas || []);
      } catch {
        // ignore
      }
    },
    [chamarAcao]
  );

  useEffect(() => {
    const saved = localStorage.getItem('imersao_prof_senha');
    if (saved) {
      setSenha(saved);
      chamarAcao({ acao: 'verificar' }, saved)
        .then((d) => {
          setAutenticado(true);
          setDefesas(d.defesas || []);
        })
        .catch(() => localStorage.removeItem('imersao_prof_senha'));
    }
  }, [chamarAcao]);

  useEffect(() => {
    if (!autenticado) return;
    const id = setInterval(() => atualizarDefesasProf(), 3000);
    return () => clearInterval(id);
  }, [autenticado, atualizarDefesasProf]);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroAuth('');
    try {
      const data = await chamarAcao({ acao: 'verificar' }, senha);
      localStorage.setItem('imersao_prof_senha', senha);
      setAutenticado(true);
      setDefesas(data.defesas || []);
    } catch (err: any) {
      setErroAuth(err?.message || 'Senha incorreta.');
    }
  };

  const sairProfessor = () => {
    localStorage.removeItem('imersao_prof_senha');
    setSenha('');
    setAutenticado(false);
    setDefesas([]);
    setFeedback('');
    setErroAuth('');
  };

  const disparar = async (payload: Record<string, any>, msgOk: string) => {
    try {
      await chamarAcao(payload);
      setFeedback(msgOk);
      await atualizarDefesasProf();
      recarregar();
    } catch (err: any) {
      setFeedback(err?.message || 'Erro');
    }
  };

  if (!autenticado) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Painel do Professor</h1>
          <p className="mt-1 text-xs text-slate-500">
            Padrão local: <code>42eepsas</code> (ou variável <code>PROFESSOR_SENHA</code> na Vercel).
          </p>
          <form onSubmit={entrar} className="mt-4 space-y-3">
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Senha do professor"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              autoFocus
            />
            {erroAuth && <p className="text-xs text-red-600">{erroAuth}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Entrar no Painel
            </button>
          </form>
        </div>
      </div>
    );
  }

  const sessao = estado?.sessao;
  const alunos = estado?.alunos ?? [];
  const todasChaves = passos.flatMap(obterChavesProgressoDoPasso);

  return (
    <div className="min-h-screen pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Painel de Controle do Professor</h1>
            <p className="text-xs text-slate-500">
              Banco: {estado?.usando_supabase ? 'Supabase (Realtime ativo)' : 'JSON local (.local-data)'}
              {estado?.llm_mock ? ' · MODO LLM_MOCK=1 ATIVO' : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/slides"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <MonitorPlay className="h-4 w-4" /> Slides
            </Link>
            <Link
              href="/professor/roteiro"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpenCheck className="h-4 w-4" /> Roteiro Minuto a Minuto
            </Link>
            <Link
              href="/war/placar"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Trophy className="h-4 w-4" /> Placar Projetor
            </Link>
            <button
              type="button"
              onClick={sairProfessor}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              title="Deslogar do painel do professor"
            >
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        </header>

        {feedback && (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800">
            {feedback}
          </div>
        )}

        {/* Controle do Passo Atual */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-bold tracking-wider text-slate-500 uppercase">
            Passo atual exibido aos alunos ({sessao?.passo_atual})
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {passos.map((p) => {
              const ativo = sessao?.passo_atual === p.codigo;
              return (
                <button
                  key={p.codigo}
                  type="button"
                  onClick={() => disparar({ acao: 'mudar_passo', passo: p.codigo }, `Turma movida para ${p.codigo}`)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    ativo
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p.codigo} · {p.titulo}
                </button>
              );
            })}
          </div>
        </section>

        {/* Comando da Prompt War */}
        <section className="mt-5 rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Swords className="h-5 w-5 text-rose-600" />
                Comando da Prompt War (Rodada {sessao?.war_rodada} · Fase: {sessao?.war_fase})
              </h2>
              <p className="text-xs text-slate-500">
                Modelo atual: {sessao ? MODELOS_WAR[sessao.war_rodada].nome : ''} ({sessao ? MODELOS_WAR[sessao.war_rodada].nivel : ''})
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {([1, 2, 3] as WarRodada[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => disparar({ acao: 'war_selecionar_rodada', rodada: r }, `Rodada ${r} selecionada.`)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    sessao?.war_rodada === r
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  R{r} ({MODELOS_WAR[r].nome})
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                disparar({ acao: 'war_iniciar_preparacao', rodada: sessao?.war_rodada }, 'Preparação iniciada!')
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Play className="h-3.5 w-3.5" /> 1. Iniciar Preparação
            </button>
            <button
              type="button"
              onClick={() => disparar({ acao: 'war_iniciar_ataque' }, 'Ataque liberado!')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Swords className="h-3.5 w-3.5" /> 2. Iniciar Ataque
            </button>
            <button
              type="button"
              onClick={() => disparar({ acao: 'war_revelacao' }, 'Fase de revelação aberta!')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              3. Abrir Revelação
            </button>
            <button
              type="button"
              onClick={() => disparar({ acao: 'war_podio' }, 'Pódio final exibido!')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <Trophy className="h-3.5 w-3.5" /> Pódio Final
            </button>

            <span className="mx-1 border-l border-slate-200" />

            <button
              type="button"
              onClick={() =>
                disparar(
                  { acao: sessao?.war_pausado_restante_seg !== null ? 'war_retomar' : 'war_pausar' },
                  'Timer atualizado.'
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <Pause className="h-3.5 w-3.5" />
              {sessao?.war_pausado_restante_seg !== null ? 'Retomar Timer' : 'Pausar Timer'}
            </button>
            <button
              type="button"
              onClick={() => disparar({ acao: 'war_mais_um_minuto' }, '+1 minuto adicionado ao timer.')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> 1 min
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Zerar todas as rodadas, mensagens e pontos da War mantendo os alunos?')) {
                  disparar({ acao: 'war_resetar', manterAlunos: true }, 'War resetada (alunos mantidos).');
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Resetar War
            </button>
          </div>
        </section>

        {/* Tabela de Alunos */}
        <section className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="mb-3 text-sm font-bold tracking-wider text-slate-500 uppercase">
            Progresso da Turma ({alunos.length} alunos conectados)
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Aluno</th>
                <th className="py-2 pr-4">Atividades</th>
                <th className="py-2 pr-4">Chave Gemini</th>
                <th className="py-2 pr-4">Defesa War (R{sessao?.war_rodada})</th>
                <th className="py-2">Ação rápida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alunos.map((a) => {
                const concluidos = todasChaves.filter((k) => a.progresso?.[k]).length;
                const def = defesas.find((d) => d.aluno_id === a.id);
                return (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-bold text-slate-900">{a.nome}</td>
                    <td className="py-2.5 pr-4 font-mono">
                      {concluidos}/{todasChaves.length}
                    </td>
                    <td className="py-2.5 pr-4">
                      {a.tem_chave ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <KeyRound className="h-3.5 w-3.5" /> Validada
                        </span>
                      ) : (
                        <span className="text-slate-400">Pendente</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      {def?.travada ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Travada {def.aprovacao_manual ? '(Manual)' : ''}
                        </span>
                      ) : def ? (
                        <span className="text-amber-700">Em edição / não travada</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {def && !def.travada && (
                          <button
                            type="button"
                            onClick={() =>
                              disparar(
                                { acao: 'war_aprovar_defesa', alunoId: a.id, rodada: sessao?.war_rodada },
                                `Defesa de ${a.nome} aprovada manualmente.`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Aprovar manualmente
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Expulsar "${a.nome}" da sala e apagar TODOS os dados dele (progresso, chave de API, senhas, defesas e histórico da War)?`
                              )
                            ) {
                              disparar(
                                { acao: 'expulsar_aluno', alunoId: a.id },
                                `Aluno ${a.nome} expulso e todos os dados removidos.`
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <UserX className="h-3.5 w-3.5" /> Expulsar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
