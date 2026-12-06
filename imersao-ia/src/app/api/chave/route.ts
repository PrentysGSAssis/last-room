import { NextRequest, NextResponse } from 'next/server';
import { testarChaveGemini } from '@/lib/gemini';
import { salvarChaveAluno } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const alunoId = String(body?.alunoId ?? '').trim();
    const apiKey = String(body?.apiKey ?? '').trim();

    if (!alunoId || !apiKey) {
      return NextResponse.json({ error: 'Informe alunoId e apiKey.' }, { status: 400 });
    }

    const teste = await testarChaveGemini(apiKey);
    if (!teste.ok) {
      return NextResponse.json({ ok: false, error: teste.mensagem }, { status: 400 });
    }

    await salvarChaveAluno(alunoId, apiKey);
    return NextResponse.json({ ok: true, mensagem: teste.mensagem });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message ?? 'Erro ao salvar chave.' }, { status: 500 });
  }
}
