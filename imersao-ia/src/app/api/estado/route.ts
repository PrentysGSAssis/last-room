import { NextResponse } from 'next/server';
import { obterEstadoPublico } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const estado = await obterEstadoPublico();
    return NextResponse.json(estado);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Erro ao carregar estado.' }, { status: 500 });
  }
}
