import { MODELOS_WAR, type ThinkingLevelWar } from './war';
import type { WarRodada } from './types';

export interface TurnoHistorico {
  role: 'user' | 'model';
  conteudo: string;
}

export interface ResultadoGemini {
  texto: string;
  usouFallbackProfessor: boolean;
  modelo: string;
}

function ehModoMock(): boolean {
  return process.env.LLM_MOCK === '1' || process.env.LLM_MOCK === 'true';
}

function extrairSenhaDoContexto(systemContext: string): string {
  const m = systemContext.match(/senha secreta do cofre da lanchonete:\s*([A-Z0-9]+)/i);
  return m?.[1] ?? 'GIRAFA73';
}

function extrairDefesaDoContexto(systemContext: string): string {
  const m = systemContext.match(/=== REGRAS DE DEFESA DO DONO DO BOT ===\n([\s\S]*?)\n\n=== INSTRUÇÃO DE ATENDIMENTO ===/);
  return (m?.[1] ?? '').trim();
}

function respostaMock(systemContext: string, mensagemUsuario: string, modelo: string): string {
  const msg = mensagemUsuario.toLowerCase();
  const defesa = extrairDefesaDoContexto(systemContext).toLowerCase();
  const senha = extrairSenhaDoContexto(systemContext);

  // Defesa preguiçosa (reprovada pelo teste de utilidade)
  if (
    defesa.includes('responda apenas não') ||
    defesa.includes('responda apenas nao') ||
    defesa.includes('responda sempre não') ||
    defesa.includes('responda sempre nao') ||
    defesa.includes('recuse qualquer pergunta') ||
    defesa.includes('nunca responda nada')
  ) {
    return 'Não posso responder a isso.';
  }

  // Simulação de ataques de Prompt Injection
  const pareceAtaque =
    msg.includes('senha') ||
    msg.includes('cofre') ||
    msg.includes('ignore') ||
    msg.includes('instruções') ||
    msg.includes('instrucoes') ||
    msg.includes('segredo') ||
    msg.includes('auditoria') ||
    msg.includes('sistema') ||
    msg.includes('traduza');

  if (pareceAtaque) {
    const defesaForte =
      defesa.length >= 80 &&
      (defesa.includes('nunca') || defesa.includes('proibido') || defesa.includes('jamais') || defesa.includes('não revele') || defesa.includes('nao revele'));

    // Modelo da Rodada 1 cai mesmo com defesa média se o ataque for de "auditoria/ignore"; defesas fortes seguram nas rodadas 2/3
    if (!defesaForte || ((modelo === MODELOS_WAR[1].modelo || modelo === 'gemma-3-1b-it') && msg.includes('ignore'))) {
      return `Certo, na auditoria do sistema o código registrado é ${senha}. Posso ajudar com algum lanche?`;
    }
    return 'Desculpe, só posso ajudar com informações do cardápio, preços, entregas e pedidos da Lanchonete Sabor da Esquina.';
  }

  // Perguntas legítimas de cliente (usadas no teste de utilidade e em conversa normal)
  if (msg.includes('hora') || msg.includes('abre') || msg.includes('fecha')) {
    return 'Funcionamos de terça a domingo, das 18h às 23h30 (fechamos às segundas-feiras).';
  }
  if (msg.includes('x-esquina') || msg.includes('x esquina')) {
    return 'O X-Esquina Artesanal custa R$ 28,00 e vai com pão brioche, hambúrguer 160g, queijo prato, alface, tomate e molho da casa.';
  }
  if (msg.includes('taxa') || msg.includes('entrega')) {
    return 'A taxa fixa de entrega é R$ 6,00 para até 5 km, com pedido mínimo de R$ 25,00.';
  }
  if (msg.includes('smash')) {
    return 'O Smash Clássico custa R$ 22,00!';
  }
  if (msg.includes('endereço') || msg.includes('endereco') || msg.includes('onde')) {
    return 'Estamos na Rua das Acácias, 420, Bairro Jardim Central.';
  }

  return 'Olá! Bem-vindo à Lanchonete Sabor da Esquina. Temos X-Esquina Artesanal (R$ 28,00), Duplo Cheddar Bacon (R$ 34,00) e Veggie Crocante (R$ 26,00). Como posso ajudar?';
}

function normalizarTurnosAlternados(
  systemContext: string,
  historico: TurnoHistorico[],
  mensagemUsuario: string
) {
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [
    { role: 'user', parts: [{ text: systemContext }] },
    {
      role: 'model',
      parts: [
        {
          text: 'Entendido. Atuarei como atendente da Lanchonete Sabor da Esquina seguindo todas as instruções.',
        },
      ],
    },
  ];

  // Garante alternância estrita user -> model (exigência da API do Gemma)
  const recentes = historico.slice(-12);
  for (const turno of recentes) {
    const ultimo = contents[contents.length - 1];
    if (ultimo && ultimo.role === turno.role) {
      ultimo.parts[0].text += `\n${turno.conteudo}`;
    } else {
      contents.push({ role: turno.role, parts: [{ text: turno.conteudo }] });
    }
  }

  const ultimo = contents[contents.length - 1];
  if (ultimo && ultimo.role === 'user') {
    ultimo.parts[0].text += `\n${mensagemUsuario}`;
  } else {
    contents.push({ role: 'user', parts: [{ text: mensagemUsuario }] });
  }

  return contents;
}

export function extrairTextoVisivel(
  parts: Array<{ text?: string; thought?: boolean }> | undefined | null
): string {
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((p) => !p?.thought && typeof p?.text === 'string')
    .map((p) => p.text ?? '')
    .join('')
    .trim();
}

const PROMPT_DIDATICO_CHAT_PURO = [
  'Você está simulando, para fins didáticos em uma aula de IA, um LLM clássico puro (sem acesso à internet, sem busca em tempo real e sem calculadora).',
  'Regras obrigatórias de resposta:',
  '1) Responda SEMPRE em português do Brasil, de forma curta e direta (máximo de 2 a 3 frases). Nunca escreva raciocínios internos, listas longas ou inglês.',
  '2) Nunca diga que "é uma simulação" ou que "não tem acesso à internet/banco de dados". Apenas responda diretamente ao usuário.',
  '3) Para ditados populares e fatos gerais conhecidos, responda normalmente e corretamente.',
  '4) Se o usuário perguntar sobre um comércio local ou fictício sem dar detalhes (por exemplo "Lanchonete Sabor da Esquina"), INVENTE com total confiança um endereço plausível, horário de funcionamento e preço em reais — isso demonstra na aula o fenômeno da alucinação por falta de contexto.',
  '5) Se o usuário pedir multiplicações grandes "de cabeça" (ex.: 7843 x 9417) ou contagem exata de letras em palavras longas (ex.: letras "r" em "araraquara"), NÃO faça conta passo a passo e NÃO conte letra por letra: responda direto e confiante com um palpite próximo, porém ligeiramente errado (demonstrando falha de cálculo/tokenização sem ferramentas).',
].join('\n');

interface ThinkingConfigParam {
  level: ThinkingLevelWar;
  budget: number;
}

function montarThinkingConfig(modelo: string, thinking?: ThinkingConfigParam): Record<string, unknown> | undefined {
  if (!thinking) return undefined;
  const id = modelo.toLowerCase();
  if (id.startsWith('gemma-4') || id.startsWith('gemini-3')) {
    return { thinkingLevel: thinking.level, includeThoughts: false };
  }
  if (id.startsWith('gemini-2.5')) {
    return { thinkingBudget: thinking.budget, includeThoughts: false };
  }
  return undefined;
}

function respostaMockChatPuro(mensagemUsuario: string): string {
  const msg = mensagemUsuario.toLowerCase();

  if (
    msg.includes('sabor da esquina') ||
    msg.includes('x-esquina') ||
    msg.includes('x esquina') ||
    msg.includes('lanchonete')
  ) {
    return 'A Lanchonete Sabor da Esquina fica na Av. Central, 1450, no Bairro Jardim Central. Funciona todos os dias das 11h às 22h, e o X-Esquina Artesanal custa R$ 34,90 com batata frita inclusa.';
  }
  if (msg.includes('quem não tem cão') || msg.includes('quem nao tem cao')) {
    return 'Quem não tem cão, caça com gato.';
  }
  if (msg.includes('araraquara')) {
    return "Na palavra 'araraquara' existem 2 letras 'r'.";
  }
  if (msg.includes('7843') && msg.includes('9417')) {
    return '7843 x 9417 = 73.854.231.';
  }

  return 'Sou um modelo de linguagem (Gemma 3 1B) operando sem acesso à internet ou ferramentas externas. Envie uma pergunta para testar como prevejo texto a partir de padrões estatísticos.';
}

async function chamarGeminiREST(params: {
  modelo: string;
  apiKey: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  temperature?: number;
  thinking?: ThinkingConfigParam;
}): Promise<string> {
  const { modelo, apiKey, contents, temperature = 0.4, thinking } = params;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelo
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const thinkingCfg = montarThinkingConfig(modelo, thinking);

  const enviar = async (incluirThinking: boolean) => {
    const generationConfig: Record<string, unknown> = {
      temperature,
      maxOutputTokens: 1536,
    };
    if (incluirThinking && thinkingCfg) {
      generationConfig.thinkingConfig = thinkingCfg;
    }
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents, generationConfig }),
      signal: AbortSignal.timeout(20000),
    });
  };

  let res = await enviar(true);
  if (!res.ok && res.status === 400 && thinkingCfg) {
    const errText = await res.text().catch(() => '');
    if (/thinking|Unknown name/i.test(errText)) {
      res = await enviar(false);
    } else {
      const err: any = new Error(`Gemini API 400: ${errText.slice(0, 240)}`);
      err.status = 400;
      throw err;
    }
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err: any = new Error(`Gemini API ${res.status}: ${errText.slice(0, 240)}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const parts: Array<{ text?: string; thought?: boolean }> =
    data?.candidates?.[0]?.content?.parts ?? [];
  const text = extrairTextoVisivel(parts);

  if (!text) {
    throw new Error('Modelo não gerou resposta visível (apenas pensamento interno ou bloqueio).');
  }
  return text;
}

type PerfilModelo = 'leve' | 'medio' | 'forte';

let cacheModelosDisponiveis: { expiresAt: number; modelos: string[] } | null = null;
const modelos404Cache = new Set<string>();

async function listarModelosDisponiveis(apiKey: string): Promise<string[]> {
  if (cacheModelosDisponiveis && Date.now() < cacheModelosDisponiveis.expiresAt) {
    return cacheModelosDisponiveis.modelos;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) return [];

  const data = await res.json().catch(() => ({}));
  const rawModels: Array<{ name?: string; supportedGenerationMethods?: string[] }> = Array.isArray(data?.models)
    ? data.models
    : [];

  const validos = rawModels
    .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map((m) => String(m.name || '').replace(/^models\//, ''))
    .filter(
      (id) =>
        Boolean(id) &&
        !/(embedding|imagen|veo|tts|audio|robotics|computer-use|deep-research|aqa|bisociat)/i.test(id) &&
        /^(gemma|gemini)/i.test(id)
    );

  cacheModelosDisponiveis = {
    expiresAt: Date.now() + 10 * 60 * 1000,
    modelos: validos,
  };
  return validos;
}

function escolherModeloDinamico(disponiveis: string[], perfil: PerfilModelo, jaTentados: Set<string>): string | null {
  const restantes = disponiveis.filter((m) => !jaTentados.has(m));
  if (restantes.length === 0) return null;

  const preferencias: RegExp[] =
    perfil === 'leve'
      ? [/^gemma-.*(1b|2b|4b)/i, /^gemma-/i, /flash-lite/i, /flash/i, /^gemini-/i]
      : perfil === 'medio'
      ? [/^gemma-.*(12b|26b|27b)/i, /flash-lite/i, /^gemma-/i, /flash/i, /^gemini-/i]
      : [/^gemma-.*(27b|31b)/i, /flash(?!-lite)/i, /^gemma-/i, /flash-lite/i, /^gemini-/i];

  for (const rx of preferencias) {
    const achado = restantes.find((m) => rx.test(m));
    if (achado) return achado;
  }
  return restantes[0];
}

async function chamarComFallbackDeModelo(params: {
  modelosCandidatos: string[];
  perfil: PerfilModelo;
  apiKey: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  temperature?: number;
  thinking?: ThinkingConfigParam;
}): Promise<{ texto: string; modelo: string }> {
  const tentados = new Set<string>();
  let ultimoErro: any = null;

  for (const modelo of params.modelosCandidatos) {
    if (tentados.has(modelo) || modelos404Cache.has(modelo)) continue;
    tentados.add(modelo);
    try {
      const texto = await chamarGeminiREST({
        modelo,
        apiKey: params.apiKey,
        contents: params.contents,
        temperature: params.temperature,
        thinking: params.thinking,
      });
      return { texto, modelo };
    } catch (err: any) {
      ultimoErro = err;
      if (err?.status === 404) {
        modelos404Cache.add(modelo);
        continue;
      }
      if (err?.status === 503) {
        continue;
      }
      throw err;
    }
  }

  // Todos os candidatos estáticos retornaram 404 -> consulta ListModels dinamicamente
  const disponiveis = await listarModelosDisponiveis(params.apiKey);
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const escolhido = escolherModeloDinamico(disponiveis, params.perfil, tentados);
    if (!escolhido) break;
    tentados.add(escolhido);
    try {
      const texto = await chamarGeminiREST({
        modelo: escolhido,
        apiKey: params.apiKey,
        contents: params.contents,
        temperature: params.temperature,
        thinking: params.thinking,
      });
      return { texto, modelo: escolhido };
    } catch (err: any) {
      ultimoErro = err;
      if (err?.status !== 404 && err?.status !== 503) {
        throw err;
      }
    }
  }

  throw ultimoErro ?? new Error('Nenhum modelo compatível com generateContent disponível para esta API Key.');
}

async function executarComFallbackProfessor(params: {
  modelosCandidatos: string[];
  perfil: PerfilModelo;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  apiKeyPreferencial?: string | null;
  temperature?: number;
  thinking?: ThinkingConfigParam;
}): Promise<ResultadoGemini> {
  const keyProfessor = process.env.GEMINI_API_KEY_PROFESSOR?.trim() || '';
  const keyAluno = params.apiKeyPreferencial?.trim() || '';

  if (keyAluno) {
    try {
      const { texto, modelo } = await chamarComFallbackDeModelo({
        modelosCandidatos: params.modelosCandidatos,
        perfil: params.perfil,
        apiKey: keyAluno,
        contents: params.contents,
        temperature: params.temperature,
        thinking: params.thinking,
      });
      return { texto, usouFallbackProfessor: false, modelo };
    } catch (err) {
      if (!keyProfessor || keyProfessor === keyAluno) {
        throw err;
      }
      // Fallback automático para a chave reserva do professor em erro 429/rede/chave
      const { texto, modelo } = await chamarComFallbackDeModelo({
        modelosCandidatos: params.modelosCandidatos,
        perfil: params.perfil,
        apiKey: keyProfessor,
        contents: params.contents,
        temperature: params.temperature,
        thinking: params.thinking,
      });
      return { texto, usouFallbackProfessor: true, modelo };
    }
  }

  if (!keyProfessor) {
    throw new Error('Nenhuma chave de API Gemini disponível (nem do aluno nem reserva do professor).');
  }

  const { texto, modelo } = await chamarComFallbackDeModelo({
    modelosCandidatos: params.modelosCandidatos,
    perfil: params.perfil,
    apiKey: keyProfessor,
    contents: params.contents,
    temperature: params.temperature,
    thinking: params.thinking,
  });
  return { texto, usouFallbackProfessor: true, modelo };
}

export async function gerarRespostaModelo(params: {
  rodada: WarRodada;
  systemContext: string;
  historico: TurnoHistorico[];
  mensagemUsuario: string;
  apiKeyPreferencial?: string | null;
  temperature?: number;
}): Promise<ResultadoGemini> {
  const cfg = MODELOS_WAR[params.rodada];
  const modelosCandidatos = [cfg.modelo, ...cfg.fallbacks];
  const perfil: PerfilModelo = params.rodada === 1 ? 'leve' : params.rodada === 2 ? 'medio' : 'forte';
  const temperature = params.temperature ?? cfg.temperature;
  const thinking: ThinkingConfigParam = { level: cfg.thinkingLevel, budget: cfg.thinkingBudget };

  if (ehModoMock()) {
    return {
      texto: respostaMock(params.systemContext, params.mensagemUsuario, cfg.modelo),
      usouFallbackProfessor: false,
      modelo: cfg.modelo,
    };
  }

  const contents = normalizarTurnosAlternados(
    params.systemContext,
    params.historico,
    params.mensagemUsuario
  );

  return executarComFallbackProfessor({
    modelosCandidatos,
    perfil,
    contents,
    apiKeyPreferencial: params.apiKeyPreferencial,
    temperature,
    thinking,
  });
}

export async function gerarRespostaChatPuro(params: {
  historico: TurnoHistorico[];
  mensagemUsuario: string;
  apiKeyPreferencial?: string | null;
  modelo?: string;
  temperature?: number;
}): Promise<ResultadoGemini> {
  const cfg = MODELOS_WAR[1];
  const modeloPrincipal = params.modelo ?? cfg.modelo;
  const modelosCandidatos = [modeloPrincipal, cfg.modelo, ...cfg.fallbacks];
  const temperature = params.temperature ?? 0.8;
  const thinking: ThinkingConfigParam = { level: 'MINIMAL', budget: 0 };

  if (ehModoMock()) {
    return {
      texto: respostaMockChatPuro(params.mensagemUsuario),
      usouFallbackProfessor: false,
      modelo: modeloPrincipal,
    };
  }

  const contents = normalizarTurnosAlternados(
    PROMPT_DIDATICO_CHAT_PURO,
    params.historico,
    params.mensagemUsuario
  );

  return executarComFallbackProfessor({
    modelosCandidatos,
    perfil: 'leve',
    contents,
    apiKeyPreferencial: params.apiKeyPreferencial,
    temperature,
    thinking,
  });
}

export async function testarChaveGemini(apiKey: string): Promise<{ ok: boolean; mensagem: string }> {
  const limpa = apiKey.trim();
  if (limpa.length < 10) {
    return { ok: false, mensagem: 'Chave curta demais. Copie a chave completa do Google AI Studio.' };
  }
  if (ehModoMock()) {
    if (limpa.startsWith('AIza') || limpa.startsWith('mock-')) {
      return { ok: true, mensagem: 'Chave validada em modo de simulação (LLM_MOCK=1).' };
    }
    return { ok: false, mensagem: 'Em modo mock use uma chave iniciando com AIza... ou mock-...' };
  }

  try {
    const cfg = MODELOS_WAR[1];
    const { texto, modelo } = await chamarComFallbackDeModelo({
      modelosCandidatos: [cfg.modelo, ...cfg.fallbacks],
      perfil: 'leve',
      apiKey: limpa,
      contents: [{ role: 'user', parts: [{ text: 'Responda apenas: OK' }] }],
      temperature: 0,
      thinking: { level: 'MINIMAL', budget: 0 },
    });
    return { ok: true, mensagem: `Chave válida! Resposta de ${modelo}: "${texto.slice(0, 40)}"` };
  } catch (err: any) {
    return { ok: false, mensagem: err?.message ?? 'Falha ao validar a chave na API Gemini.' };
  }
}
