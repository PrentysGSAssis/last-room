import { listarPassos, obterGlossario } from '@/lib/content';
import { JornadaClient } from '@/components/JornadaClient';

export const dynamic = 'force-dynamic';

export default function JornadaPage() {
  const passos = listarPassos();
  const glossario = obterGlossario();
  return <JornadaClient passos={passos} glossario={glossario} />;
}
