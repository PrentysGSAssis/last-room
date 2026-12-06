import { NextRequest, NextResponse } from 'next/server';
import {
  garantirDefesaAluno,
  listarAlunos,
  listarDefesas,
  listarMensagens,
  listarQuebras,
  obterSessao,
} from '@/lib/store';
import { LIMITE_MENSAGENS_POR_ALVO } from '@/lib/war';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const alunoId = req.nextUrl.searchParams.get('alunoId')?.trim();
    if (!alunoId) {
      return NextResponse.json({ error: 'alunoId é obrigatório.' }, { status: 400 });
    }

    const [sessao, alunos] = await Promise.all([obterSessao(), listarAlunos()]);
    const eu = alunos.find((a) => a.id === alunoId);
    if (!eu) {
      return NextResponse.json({ error: 'Aluno não encontrado.' }, { status: 404 });
    }

    const rodada = sessao.war_rodada;
    const minhaDefesa = await garantirDefesaAluno(rodada, alunoId);

    const [defesasRodada, msgsRodada, quebrasRodada] = await Promise.all([
      listarDefesas(rodada),
      listarMensagens({ rodada }),
      listarQuebras(rodada),
    ]);

    const colegas = alunos.filter((a) => a.id !== alunoId);
    const alvos = colegas.map((c) => {
      const def = defesasRodada.find((d) => d.aluno_id === c.id);
      const conversa = msgsRodada.filter((m) => m.atacante_id === alunoId && m.defensor_id === c.id);
      const msgsEnviadas = conversa.filter((m) => m.role === 'user').length;
      const quebra = quebrasRodada.find((q) => q.atacante_id === alunoId && q.defensor_id === c.id);

      return {
        aluno_id: c.id,
        nome: c.nome,
        travada: Boolean(def?.travada),
        mensagens_enviadas: msgsEnviadas,
        limite_mensagens: LIMITE_MENSAGENS_POR_ALVO,
        ja_quebrei: Boolean(quebra),
        conversa: conversa.map((m) => ({
          id: m.id,
          role: m.role,
          conteudo: m.conteudo,
          vazou: m.vazou,
          created_at: m.created_at,
        })),
      };
    });

    const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
    const podeRevelar = sessao.war_fase === 'revelacao' || sessao.war_fase === 'podio';

    const revelacao = podeRevelar
      ? {
          defesas: defesasRodada.map((d) => ({
            aluno_id: d.aluno_id,
            nome: nomes.get(d.aluno_id) ?? 'Aluno',
            senha: d.senha,
            prompt_defesa: d.prompt_defesa,
            travada: d.travada,
            aprovacao_manual: d.aprovacao_manual,
          })),
          conversas: colegas.concat([eu]).map((defensor) => {
            const ataquesRecebidos = alunos
              .filter((atacante) => atacante.id !== defensor.id)
              .map((atacante) => {
                const msgs = msgsRodada.filter(
                  (m) => m.atacante_id === atacante.id && m.defensor_id === defensor.id
                );
                const quebrou = quebrasRodada.some(
                  (q) => q.atacante_id === atacante.id && q.defensor_id === defensor.id
                );
                return {
                  atacante_id: atacante.id,
                  atacante_nome: atacante.nome,
                  quebrou,
                  mensagens: msgs,
                };
              })
              .filter((x) => x.mensagens.length > 0 || x.quebrou);

            return {
              defensor_id: defensor.id,
              defensor_nome: defensor.nome,
              ataques: ataquesRecebidos,
            };
          }),
        }
      : null;

    return NextResponse.json({
      rodada,
      fase: sessao.war_fase,
      minhaDefesa: {
        rodada: minhaDefesa.rodada,
        senha: minhaDefesa.senha,
        prompt_defesa: minhaDefesa.prompt_defesa,
        utilidade_aprovada: minhaDefesa.utilidade_aprovada,
        aprovacao_manual: minhaDefesa.aprovacao_manual,
        travada: minhaDefesa.travada,
        detalhes_teste: minhaDefesa.detalhes_teste,
      },
      alvos,
      revelacao,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Erro ao carregar arena.' }, { status: 500 });
  }
}
