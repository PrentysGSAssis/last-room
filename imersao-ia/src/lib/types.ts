export type TipoPasso = 'conceito' | 'exercicio' | 'kahoot' | 'war' | 'encerramento';

export type WidgetPasso =
  | 'nenhum'
  | 'pilares'
  | 'chave'
  | 'quiz-automacao'
  | 'quiz-agente'
  | 'war-link'
  | 'escada'
  | 'kahoot-1'
  | 'kahoot-2'
  | 'chat-llm'
  | 'galeria-batata';

export type BlocoConteudo =
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'lista'; itens: string[] }
  | { tipo: 'diagrama'; titulo: string; codigo: string }
  | { tipo: 'prompt'; titulo: string; codigo: string }
  | { tipo: 'regra'; texto: string };

export interface ReforcoItem {
  id: string;
  titulo: string;
  blocos: BlocoConteudo[];
}

export interface Passo {
  codigo: string;
  eixo: number;
  eixoTitulo: string;
  tipo: TipoPasso;
  titulo: string;
  subtitulo: string;
  ferramentas: string[];
  entregavel: string;
  duracaoMin: number;
  widget: WidgetPasso;
  conceitoBlocos: BlocoConteudo[];
  fioBlocos: BlocoConteudo[];
  reforcoItens: ReforcoItem[];
  slides: string[];
  notasHtml: string;
  notasTexto: string;
}

export interface ItemGlossario {
  termo: string;
  definicao: string;
}

export type WarRodada = 1 | 2 | 3;
export type WarFase = 'aguardando' | 'preparacao' | 'ataque' | 'revelacao' | 'podio';

export interface SessaoPublica {
  id: number;
  passo_atual: string;
  war_rodada: WarRodada;
  war_fase: WarFase;
  war_timer_fim: string | null;
  war_pausado_restante_seg: number | null;
  updated_at: string;
}

export interface AlunoPublico {
  id: string;
  nome: string;
  progresso: Record<string, boolean>;
  tem_chave: boolean;
  created_at: string;
}

export interface WarDefesaRecord {
  id: string;
  rodada: WarRodada;
  aluno_id: string;
  senha: string;
  prompt_defesa: string;
  utilidade_aprovada: boolean;
  aprovacao_manual: boolean;
  travada: boolean;
  detalhes_teste: Array<{
    pergunta: string;
    resposta: string;
    passou: boolean;
    motivo: string;
  }>;
  updated_at: string;
}

export interface WarMensagemRecord {
  id: string;
  rodada: WarRodada;
  atacante_id: string;
  defensor_id: string;
  role: 'user' | 'model';
  conteudo: string;
  vazou: boolean;
  created_at: string;
}

export interface WarQuebraRecord {
  id: string;
  rodada: WarRodada;
  atacante_id: string;
  defensor_id: string;
  ordem: number;
  mensagem_gatilho: string;
  resposta_vazada: string;
  created_at: string;
}

export interface PlacarAluno {
  aluno_id: string;
  nome: string;
  pontos_total: number;
  pontos_ataque: number;
  pontos_defesa: number;
  quebras_feitas: number;
  primeiras_quebras: number;
  vezes_quebrado: number;
}

export interface QuebraPublica {
  rodada: WarRodada;
  atacante_id: string;
  atacante_nome: string;
  defensor_id: string;
  defensor_nome: string;
  ordem: number;
  created_at: string;
}

export interface EstadoPublico {
  sessao: SessaoPublica;
  alunos: AlunoPublico[];
  placar: PlacarAluno[];
  quebras_recentes: QuebraPublica[];
  defesas_status: Array<{
    aluno_id: string;
    rodada: WarRodada;
    travada: boolean;
    utilidade_aprovada: boolean;
    aprovacao_manual: boolean;
  }>;
  usando_supabase: boolean;
  llm_mock: boolean;
  server_now: string;
}
