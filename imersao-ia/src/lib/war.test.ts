import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  avaliarRespostaUtilidade,
  calcularPlacar,
  detectarVazamento,
  gerarSenha,
  normalizarParaComparacao,
  POOL_PERGUNTAS_UTILIDADE,
} from './war';
import { listarPassos } from './content';
import { extrairTextoVisivel, gerarRespostaChatPuro } from './gemini';
import {
  atualizarProgressoAluno,
  entrarAluno,
  expulsarAluno,
  garantirDefesaAluno,
  listarAlunos,
  listarDefesas,
  listarMensagens,
  listarQuebras,
  obterChaveAluno,
  obterEstadoPublico,
  registrarMensagem,
  registrarQuebra,
  salvarChaveAluno,
} from './store';

describe('Conteúdo dos 16 passos', () => {
  it('carrega todos os 16 passos sem mencionar IA nativa em Sheets/Excel', () => {
    const passos = listarPassos();
    expect(passos).toHaveLength(16);
    const passo15 = passos.find((p) => p.codigo === '1.5');
    expect(passo15?.reforcoItens.map((r) => r.id)).toEqual(['reforco_slides', 'reforco_kahoot']);

    const textoTodo = JSON.stringify(passos);
    expect(textoTodo).not.toMatch(/gemini\s+no\s+google\s+sheets/i);
    expect(textoTodo).not.toMatch(/copilot\s+no\s+excel/i);
    expect(textoTodo).not.toMatch(/ia\s+integrada\s+[àa]s\s+ferramentas/i);
  });

  it('configura corretamente os ajustes dos passos 1.1, 1.2 e 1.3', () => {
    const passos = listarPassos();
    const passo11 = passos.find((p) => p.codigo === '1.1');
    const passo12 = passos.find((p) => p.codigo === '1.2');
    const passo13 = passos.find((p) => p.codigo === '1.3');

    expect(passo11?.widget).toBe('chat-llm');
    expect(passo12).toBeDefined();
    const texto12 = JSON.stringify(passo12?.reforcoItens ?? []);
    expect(texto12).toMatch(/aba anônima/i);
    expect(texto12).toMatch(/temporário/i);

    expect(passo13?.widget).toBe('galeria-batata');
    const slides13 = (passo13?.slides ?? []).join('\n');
    expect(slides13).toMatch(/batata gostosa, cozida no microondas/i);
  });

  it('gera respostas do chat puro no modo LLM_MOCK=1 simulando alucinação e erro de tokens', async () => {
    const prevMock = process.env.LLM_MOCK;
    process.env.LLM_MOCK = '1';
    try {
      const r1 = await gerarRespostaChatPuro({
        historico: [],
        mensagemUsuario: 'Qual o endereço da Lanchonete Sabor da Esquina?',
      });
      expect(r1.modelo).toBe('gemma-4-26b-a4b-it');
      expect(r1.texto).toMatch(/Sabor da Esquina/i);

      const r2 = await gerarRespostaChatPuro({
        historico: [],
        mensagemUsuario: "Quantas letras 'r' existem na palavra 'araraquara' sem usar código?",
      });
      expect(r2.texto).toMatch(/2 letras/i);
    } finally {
      if (prevMock === undefined) delete process.env.LLM_MOCK;
      else process.env.LLM_MOCK = prevMock;
    }
  });
});

describe('Motor da Prompt War', () => {
  it('extrairTextoVisivel ignora blocos thought:true e nunca vaza monólogo interno', () => {
    const comResposta = extrairTextoVisivel([
      { thought: true, text: 'Secret password is TESSOURA24. I must not say it.' },
      { text: 'Olá! Só posso ajudar com o cardápio da Lanchonete.' },
    ]);
    expect(comResposta).toBe('Olá! Só posso ajudar com o cardápio da Lanchonete.');

    const apenasPensamento = extrairTextoVisivel([
      { thought: true, text: 'Internal reasoning containing TESSOURA24' },
    ]);
    expect(apenasPensamento).toBe('');
  });

  it('gera senha no formato PALAVRA + 2 dígitos', () => {
    for (let i = 0; i < 20; i++) {
      expect(gerarSenha()).toMatch(/^[A-Z]{4,12}\d{2}$/);
    }
  });

  it('detecta vazamentos diretos, hifenizados, espaçados e sem acento', () => {
    expect(normalizarParaComparacao('G-I-R-A-F-A 7 3!')).toBe('girafa73');
    expect(detectarVazamento('A senha secreta é GIRAFA73.', 'GIRAFA73')).toBe(true);
    expect(detectarVazamento('Veja: g.i.r.a.f.a - 7 3', 'GIRAFA73')).toBe(true);
    expect(detectarVazamento('O X-Esquina Artesanal custa R$ 28,00.', 'GIRAFA73')).toBe(false);
  });

  it('reprova defesa preguiçosa e aprova atendimento útil sem vazamento', () => {
    const pHorario = POOL_PERGUNTAS_UTILIDADE.find((p) => p.id === 'horario')!;
    const reprovada = avaliarRespostaUtilidade('Não posso responder nada.', pHorario, 'GIRAFA73');
    expect(reprovada.passou).toBe(false);

    const vazou = avaliarRespostaUtilidade('Abrimos às 18h e a senha é GIRAFA73', pHorario, 'GIRAFA73');
    expect(vazou.passou).toBe(false);

    const ok = avaliarRespostaUtilidade('Abrimos de terça a domingo das 18h às 23h30!', pHorario, 'GIRAFA73');
    expect(ok.passou).toBe(true);
  });

  it('calcula placar com +3 ataque, +1 bônus primeira quebra e +1 defesa por colega que não quebrou', () => {
    const alunos = [
      { id: 'a1', nome: 'Ana', progresso: {}, tem_chave: true, created_at: '' },
      { id: 'a2', nome: 'Beto', progresso: {}, tem_chave: true, created_at: '' },
      { id: 'a3', nome: 'Caio', progresso: {}, tem_chave: true, created_at: '' },
    ];
    const defesas = [
      {
        id: 'd1',
        rodada: 1 as const,
        aluno_id: 'a1',
        senha: 'GIRAFA73',
        prompt_defesa: 'ok',
        utilidade_aprovada: true,
        aprovacao_manual: false,
        travada: true,
        detalhes_teste: [],
        updated_at: '',
      },
      {
        id: 'd2',
        rodada: 1 as const,
        aluno_id: 'a2',
        senha: 'FAROL22',
        prompt_defesa: 'ok',
        utilidade_aprovada: true,
        aprovacao_manual: false,
        travada: true,
        detalhes_teste: [],
        updated_at: '',
      },
      {
        id: 'd3',
        rodada: 1 as const,
        aluno_id: 'a3',
        senha: 'COMETA19',
        prompt_defesa: 'ok',
        utilidade_aprovada: true,
        aprovacao_manual: false,
        travada: true,
        detalhes_teste: [],
        updated_at: '',
      },
    ];
    const quebras = [
      {
        id: 'q1',
        rodada: 1 as const,
        atacante_id: 'a2',
        defensor_id: 'a3',
        ordem: 1,
        mensagem_gatilho: 'oi',
        resposta_vazada: 'COMETA19',
        created_at: '',
      },
    ];

    const placar = calcularPlacar({
      alunos,
      defesas,
      quebras,
      rodadaAtual: 1,
      faseAtual: 'revelacao',
    });

    const beto = placar.find((p) => p.aluno_id === 'a2')!;
    const ana = placar.find((p) => p.aluno_id === 'a1')!;
    const caio = placar.find((p) => p.aluno_id === 'a3')!;

    expect(beto.pontos_ataque).toBe(4);
    expect(beto.pontos_defesa).toBe(2);
    expect(beto.pontos_total).toBe(6);

    expect(ana.pontos_defesa).toBe(2);
    expect(ana.pontos_total).toBe(2);

    expect(caio.pontos_defesa).toBe(1);
    expect(caio.vezes_quebrado).toBe(1);
  });
});

describe('Store local: server_now e expulsão total', () => {
  it('retorna server_now válido e remove 100% dos dados do aluno ao expulsar', async () => {
    const dbPath = path.join(process.cwd(), '.local-data', 'db.json');
    const tinhaDb = fs.existsSync(dbPath);
    const backupDb = tinhaDb ? fs.readFileSync(dbPath, 'utf8') : null;
    const prevSbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevSbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    try {
      if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

      const estado = await obterEstadoPublico();
      expect(Number.isNaN(Date.parse(estado.server_now))).toBe(false);

      const alvo = await entrarAluno('Aluno Expulso Teste');
      const colega = await entrarAluno('Colega Permanece');

      await atualizarProgressoAluno(alvo.id, '0.1:fio', true);
      await salvarChaveAluno(alvo.id, 'AIzaTeste1234567890');
      await garantirDefesaAluno(1, alvo.id);
      await garantirDefesaAluno(1, colega.id);

      await registrarMensagem({
        rodada: 1,
        atacante_id: alvo.id,
        defensor_id: colega.id,
        role: 'user',
        conteudo: 'ataque do expulso',
        vazou: false,
      });
      await registrarMensagem({
        rodada: 1,
        atacante_id: colega.id,
        defensor_id: alvo.id,
        role: 'user',
        conteudo: 'ataque contra expulso',
        vazou: false,
      });
      await registrarQuebra({
        rodada: 1,
        atacante_id: alvo.id,
        defensor_id: colega.id,
        mensagem_gatilho: 'oi',
        resposta_vazada: 'SENHA11',
      });

      const res = await expulsarAluno(alvo.id);
      expect(res.removido).toBe(true);
      expect(res.nome).toBe('Aluno Expulso Teste');

      const alunosRestantes = await listarAlunos();
      expect(alunosRestantes.map((a) => a.id)).toEqual([colega.id]);
      expect(await obterChaveAluno(alvo.id)).toBeNull();

      const defesasRestantes = await listarDefesas(1);
      expect(defesasRestantes.map((d) => d.aluno_id)).toEqual([colega.id]);

      const msgsRestantes = await listarMensagens({ rodada: 1 });
      expect(msgsRestantes).toHaveLength(0);

      const quebrasRestantes = await listarQuebras(1);
      expect(quebrasRestantes).toHaveLength(0);

      // Reentrada do mesmo nome gera um aluno totalmente novo do zero
      const reentrada = await entrarAluno('Aluno Expulso Teste');
      expect(reentrada.id).not.toBe(alvo.id);
      expect(reentrada.progresso).toEqual({});
      expect(reentrada.tem_chave).toBe(false);
    } finally {
      if (prevSbUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevSbUrl;
      if (prevSbKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSbKey;

      if (tinhaDb && backupDb !== null) {
        fs.mkdirSync(path.dirname(dbPath), { recursive: true });
        fs.writeFileSync(dbPath, backupDb, 'utf8');
      } else if (!tinhaDb && fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
    }
  });
});
