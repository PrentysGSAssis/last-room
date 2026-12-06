import { NextRequest, NextResponse } from 'next/server';
import { atualizarProgressoAluno } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const alunoId = String(body?.alunoId ?? '');
    const chave = String(body?.chave ?? '');
    const marcado = Boolean(body?.marcado);
    if (!alunoId || !chave) {
      return NextResponse.json({ error: 'Parâmetros obrigatórios ausentes.' }, { status: 400 });
    }
    const aluno = await atualizarProgressoAluno(alunoId, chave, marcado);
    return NextResponse.json({ aluno });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Erro ao atualizar progresso.' }, { status: 400 });
  }
}
