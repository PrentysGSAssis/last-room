import { NextRequest, NextResponse } from 'next/server';
import { entrarAluno } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const aluno = await entrarAluno(String(body?.nome ?? ''));
    return NextResponse.json({ aluno });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Não foi possível entrar.' }, { status: 400 });
  }
}
