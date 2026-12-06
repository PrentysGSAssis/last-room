'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, Maximize2, NotebookText, Radio, Users } from 'lucide-react';
import { passoConcluido } from '@/lib/progresso';
import { useEstadoSincronizado } from '@/lib/supabase-browser';
import type { Passo } from '@/lib/types';

const KAHOOT_PILL_ACCENTS = [
  'border-sky-500/50 bg-sky-500/15 text-sky-100',
  'border-violet-500/50 bg-violet-500/15 text-violet-100',
  'border-amber-500/50 bg-amber-500/15 text-amber-100',
  'border-fuchsia-500/50 bg-fuchsia-500/15 text-fuchsia-100',
  'border-cyan-500/50 bg-cyan-500/15 text-cyan-100',
];

interface SlideItem {
  passoCodigo: string;
  eixoTitulo: string;
  passoTitulo: string;
  markdown: string;
  notas: string;
}

function renderSlideMarkdown(md: string) {
  const linhas = md.split('\n');
  const elementos: React.ReactNode[] = [];
  let i = 0;

  while (i < linhas.length) {
    const l = linhas[i];
    const t = l.trim();
    if (!t) {
      i++;
      continue;
    }
    if (t.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < linhas.length && !linhas[i].trim().startsWith('```')) {
        codeLines.push(linhas[i]);
        i++;
      }
      i++;
      elementos.push(
        <pre
          key={elementos.length}
          className="my-4 overflow-x-auto rounded-2xl border border-slate-700 bg-slate-950 p-6 font-mono text-lg leading-relaxed text-emerald-300 sm:text-xl"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }
    if (t.startsWith('# ')) {
      elementos.push(
        <h1 key={elementos.length} className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          {t.slice(2)}
        </h1>
      );
      i++;
      continue;
    }
    if (t.startsWith('### ')) {
      elementos.push(
        <h2 key={elementos.length} className="mt-2 text-xl font-semibold text-sky-300 sm:text-2xl">
          {t.slice(4)}
        </h2>
      );
      i++;
      continue;
    }
    if (t.startsWith('> ')) {
      elementos.push(
        <blockquote
          key={elementos.length}
          className="my-4 rounded-xl border-l-4 border-sky-400 bg-sky-950/50 px-5 py-4 text-xl text-sky-100 italic sm:text-2xl"
        >
          {t.slice(2)}
        </blockquote>
      );
      i++;
      continue;
    }
    if (/^([-*]|\d+\.)\s+/.test(t)) {
      const itens: string[] = [];
      while (i < linhas.length && /^([-*]|\d+\.)\s+/.test(linhas[i].trim())) {
        itens.push(linhas[i].trim().replace(/^([-*]|\d+\.)\s+/, ''));
        i++;
      }
      elementos.push(
        <ul key={elementos.length} className="my-4 space-y-3 text-xl text-slate-100 sm:text-2xl">
          {itens.map((item, j) => (
            <li key={j} className="flex items-start gap-3">
              <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400" />
              <span>{item.replace(/\*\*/g, '')}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    elementos.push(
      <p key={elementos.length} className="my-2 text-lg text-slate-200 sm:text-2xl">
        {t.replace(/\*\*/g, '')}
      </p>
    );
    i++;
  }

  return elementos;
}

export function SlidesClient({ passos }: { passos: Passo[] }) {
  const slides: SlideItem[] = useMemo(() => {
    const out: SlideItem[] = [];
    for (const p of passos) {
      if (p.slides.length === 0) {
        out.push({
          passoCodigo: p.codigo,
          eixoTitulo: p.eixoTitulo,
          passoTitulo: p.titulo,
          markdown: `# ${p.codigo} ${p.titulo}\n### ${p.subtitulo}`,
          notas: p.notasTexto,
        });
      } else {
        for (const s of p.slides) {
          out.push({
            passoCodigo: p.codigo,
            eixoTitulo: p.eixoTitulo,
            passoTitulo: p.titulo,
            markdown: s,
            notas: p.notasTexto,
          });
        }
      }
    }
    return out;
  }, [passos]);

  const [indice, setIndice] = useState(0);
  const [senhaProf, setSenhaProf] = useState('');
  const [sincronizado, setSincronizado] = useState(false);
  const { estado } = useEstadoSincronizado(2000);

  useEffect(() => {
    const saved = localStorage.getItem('imersao_prof_senha') || '';
    if (saved) {
      setSenhaProf(saved);
      setSincronizado(true);
    }
  }, []);

  const atual = slides[indice] ?? slides[0];
  const passoAtualObj = useMemo(
    () => passos.find((p) => p.codigo === atual?.passoCodigo),
    [passos, atual]
  );
  const alunos = useMemo(() => estado?.alunos ?? [], [estado?.alunos]);
  const concluidosNoPasso = useMemo(() => {
    if (!passoAtualObj) return 0;
    return alunos.filter((a) => passoConcluido(passoAtualObj, a.progresso)).length;
  }, [alunos, passoAtualObj]);

  // Notifica janela de notas (/slides/notas) e servidor quando autorizado
  useEffect(() => {
    if (!atual) return;
    try {
      const ch = new BroadcastChannel('imersao-slides-notas');
      ch.postMessage({ indice, total: slides.length, slide: atual });
      ch.close();
    } catch {
      // ignore if BroadcastChannel not supported
    }

    if (sincronizado && senhaProf) {
      fetch('/api/professor/acao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-professor-senha': senhaProf },
        body: JSON.stringify({ acao: 'mudar_passo', passo: atual.passoCodigo }),
      }).catch(() => {});
    }
  }, [atual, indice, slides.length, sincronizado, senhaProf]);

  const irPara = useCallback(
    (novo: number) => {
      setIndice(Math.max(0, Math.min(slides.length - 1, novo)));
    },
    [slides.length]
  );

  const abrirNotas = useCallback(() => {
    window.open('/slides/notas', 'notas-apresentador', 'width=720,height=640');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        irPara(indice + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        irPara(indice - 1);
      } else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } else if (e.key.toLowerCase() === 's') {
        abrirNotas();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [indice, irPara, abrirNotas]);

  const ativarSincronizacao = async () => {
    if (sincronizado) {
      setSincronizado(false);
      return;
    }
    const tentativa = window.prompt('Digite a senha do professor para sincronizar a turma ao vivo:', senhaProf || '');
    if (!tentativa) return;
    const res = await fetch('/api/professor/acao', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-professor-senha': tentativa },
      body: JSON.stringify({ acao: 'mudar_passo', passo: atual.passoCodigo }),
    });
    if (res.ok) {
      localStorage.setItem('imersao_prof_senha', tentativa);
      setSenhaProf(tentativa);
      setSincronizado(true);
    } else {
      window.alert('Senha do professor incorreta.');
    }
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col justify-between overflow-x-hidden bg-[#080F1E] text-white">
      {/* Barra superior discreta */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-6 py-3 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-blue-600 px-2.5 py-1 font-mono font-bold text-white">
            Passo {atual.passoCodigo}
          </span>
          <span className="text-slate-400">{atual.eixoTitulo}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={ativarSincronizacao}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
              sincronizado
                ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {sincronizado ? <Radio className="h-3.5 w-3.5 animate-pulse" /> : <Lock className="h-3.5 w-3.5" />}
            <span>{sincronizado ? 'Turma sincronizada' : 'Sincronizar turma'}</span>
          </button>

          <button
            type="button"
            onClick={abrirNotas}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:bg-slate-800"
            title="Atalho: tecla S"
          >
            <NotebookText className="h-3.5 w-3.5" />
            <span>Notas (S)</span>
          </button>

          <button
            type="button"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:bg-slate-800"
            title="Atalho: tecla F"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Tela cheia (F)</span>
          </button>

          <Link
            href="/professor"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:bg-slate-800"
          >
            Painel
          </Link>
        </div>
      </header>

      {/* Painel estilo Kahoot com todos os alunos logados */}
      <section className="border-b border-slate-800/80 bg-slate-900/60 px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <Users className="h-3.5 w-3.5 text-sky-400" />
            <span>{alunos.length} na sala</span>
            {alunos.length > 0 && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                {concluidosNoPasso}/{alunos.length} concluíram {atual.passoCodigo}
              </span>
            )}
          </div>

          {alunos.length === 0 ? (
            <span className="text-xs text-slate-400">
              Aguardando alunos entrarem na plataforma...
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {alunos.map((a, idx) => {
                const concluiu = passoAtualObj ? passoConcluido(passoAtualObj, a.progresso) : false;
                const accent = KAHOOT_PILL_ACCENTS[idx % KAHOOT_PILL_ACCENTS.length];
                return (
                  <span
                    key={a.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-tight transition ${
                      concluiu
                        ? 'border-emerald-400/70 bg-emerald-500/25 text-emerald-200 shadow-xs'
                        : accent
                    }`}
                  >
                    {concluiu && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                    <span>{a.nome}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Conteúdo central do slide */}
      <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col justify-center px-8 py-10">
        {renderSlideMarkdown(atual.markdown)}
      </main>

      {/* Rodapé de navegação */}
      <footer className="flex items-center justify-between border-t border-slate-800/80 px-6 py-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => irPara(indice - 1)}
            disabled={indice === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Anterior
          </button>
          <button
            type="button"
            onClick={() => irPara(indice + 1)}
            disabled={indice === slides.length - 1}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            Próximo <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <select
          value={indice}
          onChange={(e) => irPara(Number(e.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200"
        >
          {slides.map((s, idx) => (
            <option key={idx} value={idx}>
              Slide {idx + 1}/{slides.length} — {s.passoCodigo} {s.passoTitulo}
            </option>
          ))}
        </select>

        <span>Setas ←/→ · F tela cheia · S notas</span>
      </footer>
    </div>
  );
}
