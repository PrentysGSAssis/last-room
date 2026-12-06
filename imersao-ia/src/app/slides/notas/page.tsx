'use client';

import { useEffect, useState } from 'react';

interface PayloadNotas {
  indice: number;
  total: number;
  slide: {
    passoCodigo: string;
    passoTitulo: string;
    notas: string;
  };
}

export default function SlidesNotasPage() {
  const [dados, setDados] = useState<PayloadNotas | null>(null);

  useEffect(() => {
    const ch = new BroadcastChannel('imersao-slides-notas');
    ch.onmessage = (ev) => {
      if (ev.data?.slide) setDados(ev.data);
    };
    return () => ch.close();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-2xl">
        <div className="text-xs font-bold tracking-wider text-sky-400 uppercase">
          Notas do Apresentador (sincronizadas com /slides)
        </div>
        {dados ? (
          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h1 className="text-xl font-bold text-white">
                {dados.slide.passoCodigo} — {dados.slide.passoTitulo}
              </h1>
              <span className="font-mono text-xs text-slate-400">
                Slide {dados.indice + 1}/{dados.total}
              </span>
            </div>
            <pre className="mt-4 whitespace-pre-wrap font-sans text-base leading-relaxed text-slate-200">
              {dados.slide.notas}
            </pre>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
            Mantenha a aba <code>/slides</code> aberta e avance ou volte um slide para exibir as notas aqui em tempo real.
          </div>
        )}
      </div>
    </div>
  );
}
