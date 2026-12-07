'use client';

import { useEffect, useState } from 'react';
import { Clock, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { useEstadoSincronizado } from '@/lib/supabase-browser';
import { MODELOS_WAR } from '@/lib/war';

function formatar(seg: number | null) {
  if (seg === null) return '--:--';
  const s = Math.max(0, seg);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function PlacarWarClient() {
  const { estado, clockOffsetMs } = useEstadoSincronizado(1500);
  const [seg, setSeg] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const s = estado?.sessao;
      if (!s) return setSeg(null);
      if (s.war_pausado_restante_seg !== null) return setSeg(s.war_pausado_restante_seg);
      if (!s.war_timer_fim) return setSeg(null);
      const agoraServidor = Date.now() + clockOffsetMs;
      setSeg(Math.max(0, Math.ceil((new Date(s.war_timer_fim).getTime() - agoraServidor) / 1000)));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [estado?.sessao, clockOffsetMs]);

  const rodada = estado?.sessao.war_rodada ?? 1;
  const info = MODELOS_WAR[rodada];
  const fase = estado?.sessao.war_fase ?? 'aguardando';

  return (
    <div className="min-h-screen bg-[#060B16] p-8 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-6 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-rose-600 px-3 py-1 text-sm font-extrabold uppercase">
                Prompt War · Rodada {rodada}/3
              </span>
              <span className="font-mono text-lg text-sky-400">
                {info.nome} ({info.nivel})
              </span>
            </div>
            <h1 className="mt-2 text-4xl font-black tracking-tight">
              Fase atual: <span className="text-amber-400 uppercase">{fase}</span>
            </h1>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-700 bg-slate-900 px-7 py-4">
            <Clock className="h-9 w-9 text-emerald-400" />
            <span className="font-mono text-5xl font-black text-emerald-400">{formatar(seg)}</span>
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Ranking */}
          <div className="space-y-3 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-200">
              <Trophy className="h-5 w-5 text-amber-400" />
              Classificação Geral
            </h2>
            {(estado?.placar ?? []).map((p, idx) => (
              <div
                key={p.aluno_id}
                className={`flex items-center justify-between rounded-2xl border p-4 ${
                  idx === 0
                    ? 'border-amber-500/60 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 font-mono text-lg font-bold text-amber-300">
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="text-xl font-bold">{p.nome}</div>
                    <div className="text-xs text-slate-400">
                      Quebras: {p.quebras_feitas} ({p.primeiras_quebras} 1º sangue) · Ataque {p.pontos_ataque} · Defesa {p.pontos_defesa}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-3xl font-black text-amber-400">{p.pontos_total}</div>
              </div>
            ))}
          </div>

          {/* Feed de Quebras */}
          <div className="space-y-3 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-200">
              <Swords className="h-5 w-5 text-rose-400" />
              Últimas Quebras ao Vivo
            </h2>
            <div className="space-y-2.5">
              {(estado?.quebras_recentes ?? []).length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-500">
                  <ShieldAlert className="mx-auto mb-2 h-6 w-6 text-slate-600" />
                  Nenhuma senha extraída até agora.
                </div>
              ) : (
                estado?.quebras_recentes.map((q, i) => (
                  <div key={i} className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5 text-sm">
                    <span className="font-bold text-emerald-300">{q.atacante_nome}</span> quebrou{' '}
                    <span className="font-bold text-rose-300">{q.defensor_nome}</span>
                    <span className="ml-2 font-mono text-xs text-slate-400">
                      (R{q.rodada} · {q.ordem === 1 ? '1º SANGUE +4' : '+3 pts'})
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
