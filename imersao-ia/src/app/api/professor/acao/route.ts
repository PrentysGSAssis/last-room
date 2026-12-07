import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarSessao,
  expulsarAluno,
  garantirDefesaAluno,
  listarAlunos,
  listarDefesas,
  obterEstadoPublico,
  obterSessao,
  resetarWar,
  salvarDefesaAluno,
} from '@/lib/store';
import { MODELOS_WAR } from '@/lib/war';
import type { WarRodada } from '@/lib/types';

function verificarSenhaProfessor(req: NextRequest, body: any): boolean {
  const esperada = (process.env.PROFESSOR_SENHA || '42eepsas').trim();
  const informada = String(req.headers.get('x-professor-senha') || body?.senha || '').trim();
  return informada === esperada;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!verificarSenhaProfessor(req, body)) {
      return NextResponse.json({ error: 'Senha do professor incorreta.' }, { status: 401 });
    }

    const acao = String(body?.acao ?? '');
    const sessao = await obterSessao();

    switch (acao) {
      case 'verificar': {
        const defesas = await listarDefesas(sessao.war_rodada);
        const estado = await obterEstadoPublico();
        return NextResponse.json({ ok: true, estado, defesas });
      }

      case 'mudar_passo': {
        const passo = String(body?.passo ?? '').trim();
        if (!passo) return NextResponse.json({ error: 'Passo inválido.' }, { status: 400 });
        const nova = await atualizarSessao({ passo_atual: passo });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_selecionar_rodada': {
        const r = Number(body?.rodada);
        if (r !== 1 && r !== 2 && r !== 3) {
          return NextResponse.json({ error: 'Rodada deve ser 1, 2 ou 3.' }, { status: 400 });
        }
        const nova = await atualizarSessao({
          war_rodada: r as WarRodada,
          war_fase: 'aguardando',
          war_timer_fim: null,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_iniciar_preparacao': {
        const rodada = (body?.rodada ? Number(body.rodada) : sessao.war_rodada) as WarRodada;
        const alunos = await listarAlunos();
        await Promise.all(alunos.map((a) => garantirDefesaAluno(rodada, a.id)));
        const min = MODELOS_WAR[rodada].prepMin;
        const fim = new Date(Date.now() + min * 60 * 1000).toISOString();
        const nova = await atualizarSessao({
          passo_atual: '3.0',
          war_rodada: rodada,
          war_fase: 'preparacao',
          war_timer_fim: fim,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_iniciar_ataque': {
        const rodada = sessao.war_rodada;
        const min = MODELOS_WAR[rodada].ataqueMin;
        const fim = new Date(Date.now() + min * 60 * 1000).toISOString();
        const nova = await atualizarSessao({
          war_fase: 'ataque',
          war_timer_fim: fim,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_pausar': {
        if (!sessao.war_timer_fim) {
          return NextResponse.json({ ok: true, sessao });
        }
        const restante = Math.max(0, Math.ceil((new Date(sessao.war_timer_fim).getTime() - Date.now()) / 1000));
        const nova = await atualizarSessao({
          war_timer_fim: null,
          war_pausado_restante_seg: restante,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_retomar': {
        const seg = sessao.war_pausado_restante_seg ?? 60;
        const fim = new Date(Date.now() + seg * 1000).toISOString();
        const nova = await atualizarSessao({
          war_timer_fim: fim,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_mais_um_minuto': {
        if (sessao.war_pausado_restante_seg !== null) {
          const nova = await atualizarSessao({
            war_pausado_restante_seg: sessao.war_pausado_restante_seg + 60,
          });
          return NextResponse.json({ ok: true, sessao: nova });
        }
        const base = sessao.war_timer_fim ? Math.max(Date.now(), new Date(sessao.war_timer_fim).getTime()) : Date.now();
        const nova = await atualizarSessao({
          war_timer_fim: new Date(base + 60 * 1000).toISOString(),
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_revelacao': {
        const nova = await atualizarSessao({
          war_fase: 'revelacao',
          war_timer_fim: null,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_podio': {
        const nova = await atualizarSessao({
          war_fase: 'podio',
          war_timer_fim: null,
          war_pausado_restante_seg: null,
        });
        return NextResponse.json({ ok: true, sessao: nova });
      }

      case 'war_aprovar_defesa': {
        const alunoId = String(body?.alunoId ?? '');
        const rodada = (Number(body?.rodada) || sessao.war_rodada) as WarRodada;
        if (!alunoId) return NextResponse.json({ error: 'alunoId obrigatório.' }, { status: 400 });
        const defesa = await salvarDefesaAluno(rodada, alunoId, {
          utilidade_aprovada: true,
          aprovacao_manual: true,
          travada: true,
        });
        return NextResponse.json({ ok: true, defesa });
      }

      case 'war_resetar': {
        const manterAlunos = body?.manterAlunos !== false;
        await resetarWar(manterAlunos);
        const estado = await obterEstadoPublico();
        return NextResponse.json({ ok: true, estado });
      }

      case 'expulsar_aluno': {
        const alunoId = String(body?.alunoId ?? '').trim();
        if (!alunoId) {
          return NextResponse.json({ error: 'alunoId obrigatório.' }, { status: 400 });
        }
        const res = await expulsarAluno(alunoId);
        const [estado, defesas] = await Promise.all([
          obterEstadoPublico(),
          listarDefesas(sessao.war_rodada),
        ]);
        return NextResponse.json({ ok: true, ...res, estado, defesas });
      }

      default:
        return NextResponse.json({ error: `Ação desconhecida: ${acao}` }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Erro interno no painel.' }, { status: 500 });
  }
}
