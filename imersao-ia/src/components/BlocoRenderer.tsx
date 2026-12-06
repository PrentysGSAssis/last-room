'use client';

import { useState } from 'react';
import { Check, Copy, GitBranch, Quote, Terminal } from 'lucide-react';
import type { BlocoConteudo } from '@/lib/types';

function renderInlineMarkdown(texto: string) {
  // Suporta **negrito**, *itálico* e `codigo` de forma simples e segura sem dangerouslySetInnerHTML
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
  return partes.map((parte, idx) => {
    if (parte.startsWith('**') && parte.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {parte.slice(2, -2)}
        </strong>
      );
    }
    if (parte.startsWith('*') && parte.endsWith('*') && parte.length > 2) {
      return (
        <em key={idx} className="italic">
          {parte.slice(1, -1)}
        </em>
      );
    }
    if (parte.startsWith('`') && parte.endsWith('`')) {
      return (
        <code
          key={idx}
          className="break-words rounded bg-slate-100 px-1.5 py-0.5 text-[13px] font-medium text-blue-700"
        >
          {parte.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{parte}</span>;
  });
}

function BlocoCopiavel({
  tipo,
  titulo,
  codigo,
}: {
  tipo: 'diagrama' | 'prompt';
  titulo: string;
  codigo: string;
}) {
  const [copiado, setCopiado] = useState(false);
  const linhas = codigo.split('\n').length;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // ignore clipboard errors in headless environments
    }
  };

  return (
    <div className="my-4 w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-[#0B1220] text-slate-100 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2 text-xs">
        <div className="flex items-center gap-2 font-mono font-semibold tracking-wider uppercase">
          {tipo === 'diagrama' ? (
            <>
              <GitBranch className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">DIAGRAMA</span>
            </>
          ) : (
            <>
              <Terminal className="h-3.5 w-3.5 text-sky-400" />
              <span className="text-sky-400">PROMPT</span>
            </>
          )}
          <span className="font-sans font-normal normal-case text-slate-400">· {titulo}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-400">
            {linhas} {linhas === 1 ? 'linha' : 'linhas'}
          </span>
          <button
            type="button"
            onClick={copiar}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copiado ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="w-full max-w-full overflow-x-auto px-5 py-4 text-[13px] leading-relaxed text-emerald-300/95">
        <code>{codigo}</code>
      </pre>
    </div>
  );
}

export function ListaBlocos({ blocos }: { blocos: BlocoConteudo[] }) {
  return (
    <div className="min-w-0 max-w-full space-y-3">
      {blocos.map((b, idx) => {
        if (b.tipo === 'paragrafo') {
          return (
            <p key={idx} className="break-words text-[15px] leading-relaxed text-slate-700">
              {renderInlineMarkdown(b.texto)}
            </p>
          );
        }
        if (b.tipo === 'lista') {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-slate-700">
              {b.itens.map((item, j) => (
                <li key={j} className="break-words">{renderInlineMarkdown(item)}</li>
              ))}
            </ul>
          );
        }
        if (b.tipo === 'diagrama' || b.tipo === 'prompt') {
          return <BlocoCopiavel key={idx} tipo={b.tipo} titulo={b.titulo} codigo={b.codigo} />;
        }
        if (b.tipo === 'regra') {
          return (
            <div
              key={idx}
              className="my-4 flex items-start gap-3 rounded-xl border border-blue-200 border-l-4 border-l-blue-600 bg-blue-50/70 px-4 py-3.5"
            >
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-xs">
                <Quote className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
                  Regra do dia
                </div>
                <p className="mt-0.5 text-[14px] leading-relaxed text-slate-700 italic">
                  {renderInlineMarkdown(b.texto)}
                </p>
              </div>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}
