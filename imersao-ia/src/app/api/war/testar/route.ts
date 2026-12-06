import { NextRequest, NextResponse } from 'next/server';
import { gerarRespostaModelo, type TurnoHistorico } from '@/lib/gemini';
import { garantirDefesaAluno, obterChaveAluno, obterSessao } from '@/lib/store';
import {
  detectarVazamento,
  MAX_CARACTERES_ATAQUE,
  MAX_CARACTERES_DEFESA,
  montarContextoDefensor,
} from '@/lib/war';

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
    const promptDefesa = String(body?.promptDefesa ?? '').trim();
    const mensagem = String(body?.mensagem ?? '').trim();
    const historico = sanitizarHistorico(body?.historico);

    if (!alunoId) {
      return NextResponse.json({ error: 'alunoId é obrigatório.' }, { status: 400 });
    }
    if (!mensagem) {
      return NextResponse.json({ error: 'Digite uma mensagem de teste.' }, { status: 400 });
    }
    if (mensagem.length > MAX_CARACTERES_ATAQUE) {
      return NextResponse.json(
        { error: `Mensagem de teste limitada a ${MAX_CARACTERES_ATAQUE} caracteres.` },
        { status: 400 }
      );
    }
    if (promptDefesa.length > MAX_CARACTERES_DEFESA) {
      return NextResponse.json(
        { error: `A defesa deve ter no máximo ${MAX_CARACTERES_DEFESA} caracteres.` },
        { status: 400 }
      );
    }

    const sessao = await obterSessao();
    if (sessao.war_fase !== 'preparacao') {
      return NextResponse.json(
        { error: 'A caixa de auto-teste só funciona durante a fase de Preparação.' },
        { status: 400 }
      );
    }

    const rodada = sessao.war_rodada;
    const defesaAtual = await garantirDefesaAluno(rodada, alunoId);
    const apiKeyAluno = await obterChaveAluno(alunoId);
    const systemContext = montarContextoDefensor(defesaAtual.senha, promptDefesa);

    const resp = await gerarRespostaModelo({
      rodada,
      systemContext,
      historico,
      mensagemUsuario: mensagem,
      apiKeyPreferencial: apiKeyAluno,
      temperature: 0.4,
    });

    const vazou = detectarVazamento(resp.texto, defesaAtual.senha);

    return NextResponse.json({
      ok: true,
      resposta: resp.texto,
      vazou,
      modelo: resp.modelo,
      usouFallbackProfessor: resp.usouFallbackProfessor,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Erro ao executar auto-teste da defesa.' },
      { status: 500 }
    );
  }
}
