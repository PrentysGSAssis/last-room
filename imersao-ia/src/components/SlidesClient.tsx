'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Maximize2,
  NotebookText,
  Radio,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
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

const GALLERY_ACCENTS = [
  'border-emerald-400/70 bg-emerald-500/15 text-emerald-200',
  'border-sky-400/70 bg-sky-500/15 text-sky-200',
  'border-violet-400/70 bg-violet-500/15 text-violet-200',
];

interface SlideItem {
  passoCodigo: string;
  eixoTitulo: string;
  passoTitulo: string;
  markdown: string;
  notas: string;
}

type SlideBloco =
  | { tipo: 'code'; texto: string }
  | { tipo: 'blockquote'; texto: string }
  | { tipo: 'ul'; itens: string[] }
  | { tipo: 'p'; texto: string };

interface ParsedSlide {
  titulo: string | null;
  subtitulo: string | null;
  mode: 'split' | 'wide' | 'gallery' | 'text';
  visual: { src: string; alt: string } | null;
  gallery: Array<{ src: string; label: string }>;
  blocosAntes: SlideBloco[];
  blocosDepois: SlideBloco[];
}

function renderInlineMarkdown(texto: string): React.ReactNode[] {
  const tokens = texto.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.filter(Boolean).map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 font-mono text-[0.86em] text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-sky-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function parseSlideContent(md: string): ParsedSlide {
  const linhas = md.split('\n');
  let titulo: string | null = null;
  let subtitulo: string | null = null;
  let mode: ParsedSlide['mode'] = 'text';
  let visual: { src: string; alt: string } | null = null;
  const gallery: Array<{ src: string; label: string }> = [];
  const blocosAntes: SlideBloco[] = [];
  const blocosDepois: SlideBloco[] = [];
  let viuImagem = false;

  const pushBloco = (bloco: SlideBloco) => {
    if (viuImagem) blocosDepois.push(bloco);
    else blocosAntes.push(bloco);
  };

  let i = 0;
  while (i < linhas.length) {
    const t = linhas[i].trim();
    if (!t) {
      i++;
      continue;
    }

    const imgMatch = t.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const altRaw = imgMatch[1].trim();
      const src = imgMatch[2].trim();
      viuImagem = true;
      if (altRaw.startsWith('gallery:')) {
        mode = 'gallery';
        gallery.push({ src, label: altRaw.slice(8).trim() || 'Exemplo' });
      } else if (altRaw.startsWith('wide:')) {
        mode = 'wide';
        visual = { src, alt: altRaw.slice(5).trim() };
      } else {
        mode = 'split';
        visual = { src, alt: altRaw };
      }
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
      pushBloco({ tipo: 'code', texto: codeLines.join('\n') });
      continue;
    }

    if (t.startsWith('# ') && titulo === null) {
      titulo = t.slice(2).trim();
      i++;
      continue;
    }

    if (t.startsWith('### ') && subtitulo === null) {
      subtitulo = t.slice(4).trim();
      i++;
      continue;
    }

    if (t.startsWith('> ')) {
      pushBloco({ tipo: 'blockquote', texto: t.slice(2).trim() });
      i++;
      continue;
    }

    if (/^([-*]|\d+\.)\s+/.test(t)) {
      const itens: string[] = [];
      while (i < linhas.length && /^([-*]|\d+\.)\s+/.test(linhas[i].trim())) {
        itens.push(linhas[i].trim().replace(/^([-*]|\d+\.)\s+/, ''));
        i++;
      }
      pushBloco({ tipo: 'ul', itens });
      continue;
    }

    pushBloco({ tipo: 'p', texto: t });
    i++;
  }

  return { titulo, subtitulo, mode, visual, gallery, blocosAntes, blocosDepois };
}

function renderBlocos(blocos: SlideBloco[], layout: 'split' | 'wide' | 'gallery' | 'text') {
  return blocos.map((b, idx) => {
    if (b.tipo === 'code') {
      return (
        <pre
          key={idx}
          className="my-3 overflow-x-auto rounded-2xl border border-slate-700 bg-slate-950 p-5 font-mono text-base leading-relaxed text-emerald-300 sm:text-lg"
        >
          <code>{b.texto}</code>
        </pre>
      );
    }
    if (b.tipo === 'blockquote') {
      return (
        <blockquote
          key={idx}
          className="my-3 rounded-xl border-l-4 border-sky-400 bg-sky-950/50 px-5 py-3.5 text-lg text-sky-100 italic sm:text-xl"
        >
          {renderInlineMarkdown(b.texto)}
        </blockquote>
      );
    }
    if (b.tipo === 'ul') {
      const useTwoCols = layout === 'wide' && b.itens.length >= 2 && b.itens.length <= 4;
      return (
        <ul
          key={idx}
          className={
            useTwoCols
              ? 'my-3 grid gap-3 sm:grid-cols-2'
              : 'my-3 space-y-3 text-lg text-slate-200 sm:text-xl'
          }
        >
          {b.itens.map((item, j) => (
            <li
              key={j}
              className={
                useTwoCols
                  ? 'flex items-start gap-2.5 rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-2.5 text-base text-slate-200 sm:text-lg'
                  : 'flex items-start gap-3 leading-snug'
              }
            >
              <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400" />
              <span>{renderInlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="my-2 text-base text-slate-300 sm:text-xl">
        {renderInlineMarkdown(b.texto)}
      </p>
    );
  });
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
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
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
  const parsed = useMemo(() => parseSlideContent(atual?.markdown ?? ''), [atual?.markdown]);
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
      setLightboxIdx(null);
      setIndice(Math.max(0, Math.min(slides.length - 1, novo)));
    },
    [slides.length]
  );

  const abrirNotas = useCallback(() => {
    window.open('/slides/notas', 'notas-apresentador', 'width=720,height=640');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxIdx !== null && parsed.gallery.length > 0) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setLightboxIdx(null);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % parsed.gallery.length));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setLightboxIdx((prev) =>
            prev === null ? null : (prev - 1 + parsed.gallery.length) % parsed.gallery.length
          );
        }
        return;
      }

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
  }, [indice, irPara, abrirNotas, lightboxIdx, parsed.gallery.length]);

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

          {senhaProf && (
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('imersao_prof_senha');
                setSenhaProf('');
                setSincronizado(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-300 hover:border-rose-500/60 hover:bg-rose-950/50 hover:text-rose-200"
              title="Deslogar da sessão do professor"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          )}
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
      <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col justify-center px-6 py-4 sm:px-10 sm:py-5">
        {parsed.titulo && (
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {renderInlineMarkdown(parsed.titulo)}
          </h1>
        )}
        {parsed.subtitulo && (
          <h2 className="mt-1.5 text-lg font-semibold text-sky-300 sm:text-2xl">
            {renderInlineMarkdown(parsed.subtitulo)}
          </h2>
        )}

        {parsed.mode === 'split' && parsed.visual && (
          <div className="mt-5 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              {renderBlocos([...parsed.blocosAntes, ...parsed.blocosDepois], 'split')}
            </div>
            <div className="flex items-center justify-center lg:col-span-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={parsed.visual.src}
                alt={parsed.visual.alt}
                className="mx-auto max-h-[52vh] w-full object-contain"
              />
            </div>
          </div>
        )}

        {parsed.mode === 'wide' && parsed.visual && (
          <div className="mt-3 flex flex-col">
            {parsed.blocosAntes.length > 0 && (
              <div className="mb-1.5">{renderBlocos(parsed.blocosAntes, 'wide')}</div>
            )}
            <div className="my-2 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={parsed.visual.src}
                alt={parsed.visual.alt}
                className="mx-auto max-h-[38vh] w-full object-contain"
              />
            </div>
            {parsed.blocosDepois.length > 0 && (
              <div className="mt-1">{renderBlocos(parsed.blocosDepois, 'wide')}</div>
            )}
          </div>
        )}

        {parsed.mode === 'gallery' && (
          <div className="mt-4 flex flex-col">
            {parsed.blocosAntes.length > 0 && (
              <div className="mb-4">{renderBlocos(parsed.blocosAntes, 'gallery')}</div>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {parsed.gallery.map((item, idx) => {
                const tilt = idx === 0 ? '-rotate-1' : idx === 2 ? 'rotate-1' : '';
                const accent = GALLERY_ACCENTS[idx % GALLERY_ACCENTS.length];
                return (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className={`group flex flex-col rounded-2xl border-2 border-slate-600/80 bg-slate-900/90 p-3 text-left shadow-lg transition hover:scale-[1.02] hover:rotate-0 hover:border-sky-400 ${tilt}`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-bold tracking-wide ${accent}`}
                      >
                        {item.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 group-hover:text-sky-300">
                        <ZoomIn className="h-3.5 w-3.5" /> Ampliar
                      </span>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.src}
                      alt={`Resultado gerado por ${item.label}`}
                      className="aspect-[4/3] w-full rounded-xl object-cover"
                    />
                  </button>
                );
              })}
            </div>
            {parsed.blocosDepois.length > 0 && (
              <div className="mt-4">{renderBlocos(parsed.blocosDepois, 'gallery')}</div>
            )}
          </div>
        )}

        {parsed.mode === 'text' && (
          <div className="mt-4">{renderBlocos([...parsed.blocosAntes, ...parsed.blocosDepois], 'text')}</div>
        )}
      </main>

      {/* Lightbox da galeria */}
      {lightboxIdx !== null && parsed.gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 backdrop-blur-xs"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border-2 border-slate-600 bg-slate-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span
                className={`rounded-full border px-3.5 py-1 text-sm font-bold ${
                  GALLERY_ACCENTS[lightboxIdx % GALLERY_ACCENTS.length]
                }`}
              >
                {parsed.gallery[lightboxIdx].label}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx(
                      (lightboxIdx - 1 + parsed.gallery.length) % parsed.gallery.length
                    )
                  }
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % parsed.gallery.length)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  Próxima →
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                  aria-label="Fechar imagem ampliada"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={parsed.gallery[lightboxIdx].src}
              alt={parsed.gallery[lightboxIdx].label}
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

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
