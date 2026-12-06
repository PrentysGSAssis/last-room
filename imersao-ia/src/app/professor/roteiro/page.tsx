import Link from 'next/link';
import { obterRoteiroProfessor } from '@/lib/content';
import { PrintButton } from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default function RoteiroPage() {
  const roteiro = obterRoteiroProfessor();
  return (
    <div className="min-h-screen bg-white p-6 sm:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <Link href="/professor" className="text-sm font-semibold text-blue-600 hover:underline">
            ← Voltar ao Painel
          </Link>
          <PrintButton />
        </div>
        <article className="space-y-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
            {roteiro}
          </pre>
        </article>
      </div>
    </div>
  );
}
