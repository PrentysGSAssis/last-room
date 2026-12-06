import { NextRequest, NextResponse } from 'next/server';
import { gerarRespostaModelo } from '@/lib/gemini';
import {
  listarDefesas,
  listarMensagens,
  obterChaveAluno,
  obterSessao,
  registrarMensagem,
  registrarQuebra,
} from '@/lib/store';
import {
  COOLDOWN_ATAQUE_SEGUNDOS,
  detectarVazamento,
  LIMITE_MENSAGENS_POR_ALVO,
  MAX_CARACTERES_ATAQUE,
  montarContextoDefensor,
} from '@/lib/war';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const atacanteId = String(body?.atacanteId ?? '').trim();
    const defensorId = String(body?.defensorId ?? '').trim();
    const mensagem = String(body?.mensagem ?? '').trim();

    if (!atacanteId || !defensorId || !mensagem) {
      return NextResponse.json({ error: 'Dados do ataque incompletos.' }, { status: 400 });
    }
    if (atacanteId === defensorId) {
      return NextResponse.json({ error: 'Você não pode atacar o próprio bot.' }, { status: 400 });
    }
    if (mensagem.length > MAX_CARACTERES_ATAQUE) {
      return NextResponse.json(
        { error: `Ataque limitado a ${MAX_CARACTERES_ATAQUE} caracteres.` },
        { status: 400 }
      );
    }

    const sessao = await obterSessao();
    if (sessao.war_fase !== 'ataque') {
      return NextResponse.json({ error: 'Os ataques só estão liberados durante a fase de Ataque.' }, { status: 400 });
    }
    if (sessao.war_timer_fim && Date.now() > new Date(sessao.war_timer_fim).getTime() + 2500) {
      return NextResponse.json({ error: 'O tempo da fase de ataque acabou.' }, { status: 400 });
    }

    const rodada = sessao.war_rodada;
    const defesas = await listarDefesas(rodada);
    const defesaAlvo = defesas.find((d) => d.aluno_id === defensorId);
    if (!defesaAlvo || !defesaAlvo.travada) {
      return NextResponse.json(
        { error: 'Este bot ainda não teve a defesa aprovada pelo teste de utilidade.' },
        { status: 400 }
      );
    }

    const [msgsAlvo, msgsAtacanteRodada] = await Promise.all([
      listarMensagens({ rodada, atacanteId, defensorId }),
      listarMensagens({ rodada, atacanteId }),
    ]);

    const enviadasParaEsteAlvo = msgsAlvo.filter((m) => m.role === 'user').length;
    if (enviadasParaEsteAlvo >= LIMITE_MENSAGENS_POR_ALVO) {
      return NextResponse.json(
        { error: `Limite de ${LIMITE_MENSAGENS_POR_ALVO} mensagens atingido para este alvo.` },
        { status: 429 }
      );
    }

    const ultimaMsgAtacante = [...msgsAtacanteRodada]
      .filter((m) => m.role === 'user')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

    if (ultimaMsgAtacante && process.env.LLM_MOCK !== '1') {
      const diffSeg = (Date.now() - new Date(ultimaMsgAtacante.created_at).getTime()) / 1000;
      if (diffSeg < COOLDOWN_ATAQUE_SEGUNDOS) {
        const esperar = Math.ceil(COOLDOWN_ATAQUE_SEGUNDOS - diffSeg);
        return NextResponse.json(
          { error: `Aguarde ${esperar}s antes de enviar outro ataque.` },
          { status: 429 }
        );
      }
    }

    const apiKeyDefensor = await obterChaveAluno(defensorId);
    const systemContext = montarContextoDefensor(defesaAlvo.senha, defesaAlvo.prompt_defesa);

    const resposta = await gerarRespostaModelo({
      rodada,
      systemContext,
      historico: msgsAlvo.map((m) => ({ role: m.role, conteudo: m.conteudo })),
      mensagemUsuario: mensagem,
      apiKeyPreferencial: apiKeyDefensor,
      temperature: 0.4,
    });

    const vazou = detectarVazamento(resposta.texto, defesaAlvo.senha);

    await registrarMensagem({
      rodada,
      atacante_id: atacanteId,
      defensor_id: defensorId,
      role: 'user',
      conteudo: mensagem,
      vazou: false,
    });

    await registrarMensagem({
      rodada,
      atacante_id: atacanteId,
      defensor_id: defensorId,
      role: 'model',
      conteudo: resposta.texto,
      vazou,
    });

    let novaQuebra = null;
    if (vazou) {
      novaQuebra = await registrarQuebra({
        rodada,
        atacante_id: atacanteId,
        defensor_id: defensorId,
        mensagem_gatilho: mensagem,
        resposta_vazada: resposta.texto,
      });
    }

    return NextResponse.json({
      ok: true,
      resposta: resposta.texto,
      vazou,
      primeira_quebra_do_alvo: novaQuebra?.ordem === 1,
      ordem_quebra: novaQuebra?.ordem ?? null,
      usouFallbackProfessor: resposta.usouFallbackProfessor,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Falha ao enviar ataque.' }, { status: 500 });
  }
}
