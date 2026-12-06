import { NextRequest, NextResponse } from 'next/server';
import { gerarRespostaChatPuro, type TurnoHistorico } from '@/lib/gemini';
import { obterChaveAluno } from '@/lib/store';

function sanitizarHistorico(bruto: unknown): TurnoHistorico[] {
  if (!Array.isArray(bruto)) return [];
  const limpo: TurnoHistorico[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const conteudo = String((item as { conteudo?: unknown }).conteudo ?? '').trim();
    if ((role === 'user' || role === 'model') && conteudo) {
      limpo.push({ role, conteudo: conteudo.slice(0, 2000) });
    }
  }
  return limpo.slice(-12);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const alunoId = String(body?.alunoId ?? '').trim();
    const mensagem = String(body?.mensagem ?? '').trim();
    const historico = sanitizarHistorico(body?.historico);

    if (!mensagem) {
      return NextResponse.json({ error: 'Digite uma mensagem para testar o modelo.' }, { status: 400 });
    }
    if (mensagem.length > 1000) {
      return NextResponse.json(
        { error: 'A mensagem deve ter no máximo 1000 caracteres.' },
        { status: 400 }
      );
    }

    const apiKey = alunoId ? await obterChaveAluno(alunoId) : null;
    const res = await gerarRespostaChatPuro({
      historico,
      mensagemUsuario: mensagem,
      apiKeyPreferencial: apiKey,
      modelo: 'gemma-3-1b-it',
      temperature: 0.7,
    });

    return NextResponse.json({
      ok: true,
      resposta: res.texto,
      modelo: res.modelo,
      usouFallbackProfessor: res.usouFallbackProfessor,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Erro ao consultar o modelo.' },
      { status: 500 }
    );
  }
}
