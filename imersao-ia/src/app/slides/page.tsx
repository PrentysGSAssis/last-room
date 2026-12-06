import { listarPassos } from '@/lib/content';
import { SlidesClient } from '@/components/SlidesClient';

export const dynamic = 'force-dynamic';

export default function SlidesPage() {
  const passos = listarPassos();
  return <SlidesClient passos={passos} />;
}
