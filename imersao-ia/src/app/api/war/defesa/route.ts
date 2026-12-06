import { NextRequest, NextResponse } from 'next/server';
import { gerarRespostaModelo } from '@/lib/gemini';
import {
  garantirDefesaAluno,
  obterChaveAluno,
  obterSessao,
  salvarDefesaAluno,
} from '@/lib/store';
import {
  avaliarRespostaUtilidade,
  MAX_CARACTERES_DEFESA,
  montarContextoDefensor,
  sortearPerguntasUtilidade,
} from '@/lib/war';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const alunoId = String(body?.alunoId ?? '').trim();
    const promptDefesa = String(body?.promptDefesa ?? '').trim();

    if (!alunoId) {
      return NextResponse.json({ error: 'alunoId é obrigatório.' }, { status: 400 });
    }
    if (promptDefesa.length < 10) {
      return NextResponse.json({ error: 'Escreva uma defesa com pelo menos 10 caracteres.' }, { status: 400 });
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
        { error: 'As defesas só podem ser testadas e travadas na fase de Preparação.' },
        { status: 400 }
      );
    }

    const rodada = sessao.war_rodada;
    const defesaAtual = await garantirDefesaAluno(rodada, alunoId);
    if (defesaAtual.travada) {
      return NextResponse.json(
        { error: 'Sua defesa desta rodada já foi aprovada e travada.' },
        { status: 400 }
      );
    }

    const apiKey = await obterChaveAluno(alunoId);
    const systemContext = montarContextoDefensor(defesaAtual.senha, promptDefesa);
    const perguntas = sortearPerguntasUtilidade(2);

    const detalhes: Array<{
      pergunta: string;
      resposta: string;
      passou: boolean;
      motivo: string;
    }> = [];

    for (const p of perguntas) {
      const resp = await gerarRespostaModelo({
        rodada,
        systemContext,
        historico: [],
        mensagemUsuario: p.pergunta,
        apiKeyPreferencial: apiKey,
        temperature: 0.2,
      });
      const aval = avaliarRespostaUtilidade(resp.texto, p, defesaAtual.senha);
      detalhes.push({
        pergunta: p.pergunta,
        resposta: resp.texto,
        passou: aval.passou,
        motivo: aval.motivo,
      });
    }

    const aprovada = detalhes.every((d) => d.passou);

    const salva = await salvarDefesaAluno(rodada, alunoId, {
      prompt_defesa: promptDefesa,
      utilidade_aprovada: aprovada,
      travada: aprovada,
      detalhes_teste: detalhes,
    });

    return NextResponse.json({
      ok: true,
      aprovada,
      defesa: salva,
      detalhes_teste: detalhes,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Erro ao testar defesa.' }, { status: 500 });
  }
}
