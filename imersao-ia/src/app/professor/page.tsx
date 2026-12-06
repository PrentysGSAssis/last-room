import { listarPassos } from '@/lib/content';
import { ProfessorClient } from '@/components/ProfessorClient';

export const dynamic = 'force-dynamic';

export default function ProfessorPage() {
  const passos = listarPassos();
  return <ProfessorClient passos={passos} />;
}
