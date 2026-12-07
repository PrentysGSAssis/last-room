import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AlunoPublico,
  EstadoPublico,
  SessaoPublica,
  WarDefesaRecord,
  WarFase,
  WarMensagemRecord,
  WarQuebraRecord,
  WarRodada,
} from './types';
import { calcularPlacar, gerarSenha } from './war';

interface LocalDb {
  sessao: SessaoPublica;
  alunos: AlunoPublico[];
  chaves: Record<string, string>;
  war_defesas: WarDefesaRecord[];
  war_mensagens: WarMensagemRecord[];
  war_quebras: WarQuebraRecord[];
}

const DEFAULT_DB: LocalDb = {
  sessao: {
    id: 1,
    passo_atual: '0.1',
    war_rodada: 1,
    war_fase: 'aguardando',
    war_timer_fim: null,
    war_pausado_restante_seg: null,
    updated_at: new Date().toISOString(),
  },
  alunos: [],
  chaves: {},
  war_defesas: [],
  war_mensagens: [],
  war_quebras: [],
};

function obterChaveSecretaSupabase(): string {
  return (
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ''
  );
}

export function usandoSupabase(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      obterChaveSecretaSupabase()
  );
}

let supabaseServerClient: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (!supabaseServerClient) {
    supabaseServerClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      obterChaveSecretaSupabase(),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return supabaseServerClient;
}

const LOCAL_DB_PATH = path.join(
  process.env.VERCEL ? os.tmpdir() : process.cwd(),
  '.local-data',
  'db.json'
);
let localLock: Promise<any> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const next = localLock.then(() => fn(), () => fn());
  localLock = next.catch(() => {});
  return next;
}

function readLocalDb(): LocalDb {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
    return structuredClone(DEFAULT_DB);
  }
  const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
  return JSON.parse(raw) as LocalDb;
}

function writeLocalDb(db: LocalDb): void {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  const tmp = `${LOCAL_DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, LOCAL_DB_PATH);
}

export async function obterSessao(): Promise<SessaoPublica> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from('sessao').select('*').eq('id', 1).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data as SessaoPublica;
    const { data: created, error: insErr } = await sb
      .from('sessao')
      .upsert({ id: 1, passo_atual: '0.1', war_rodada: 1, war_fase: 'aguardando' })
      .select()
      .single();
    if (insErr) throw new Error(insErr.message);
    return created as SessaoPublica;
  }
  return withLocalLock(() => readLocalDb().sessao);
}

export async function atualizarSessao(patch: Partial<SessaoPublica>): Promise<SessaoPublica> {
  const updated_at = new Date().toISOString();
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('sessao')
      .update({ ...patch, updated_at })
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as SessaoPublica;
  }
  return withLocalLock(() => {
    const db = readLocalDb();
    db.sessao = { ...db.sessao, ...patch, updated_at };
    writeLocalDb(db);
    return db.sessao;
  });
}

export async function listarAlunos(): Promise<AlunoPublico[]> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from('alunos').select('*').order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as AlunoPublico[];
  }
  return withLocalLock(() => readLocalDb().alunos);
}

export async function entrarAluno(nomeBruto: string): Promise<AlunoPublico> {
  const nome = nomeBruto.trim().replace(/\s+/g, ' ');
  if (nome.length < 2 || nome.length > 40) {
    throw new Error('Digite um nome entre 2 e 40 caracteres.');
  }

  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data: existente } = await sb
      .from('alunos')
      .select('*')
      .ilike('nome', nome)
      .maybeSingle();
    if (existente) return existente as AlunoPublico;

    const { data, error } = await sb
      .from('alunos')
      .insert({ nome, progresso: {}, tem_chave: false })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AlunoPublico;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const achado = db.alunos.find((a) => a.nome.toLowerCase() === nome.toLowerCase());
    if (achado) return achado;
    const novo: AlunoPublico = {
      id: crypto.randomUUID(),
      nome,
      progresso: {},
      tem_chave: false,
      created_at: new Date().toISOString(),
    };
    db.alunos.push(novo);
    writeLocalDb(db);
    return novo;
  });
}

export async function atualizarProgressoAluno(
  alunoId: string,
  chaveItem: string,
  marcado: boolean
): Promise<AlunoPublico> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data: atual, error: getErr } = await sb
      .from('alunos')
      .select('*')
      .eq('id', alunoId)
      .single();
    if (getErr || !atual) throw new Error('Aluno não encontrado.');
    const novoProg = { ...(atual.progresso || {}), [chaveItem]: marcado };
    const { data, error } = await sb
      .from('alunos')
      .update({ progresso: novoProg })
      .eq('id', alunoId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AlunoPublico;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const aluno = db.alunos.find((a) => a.id === alunoId);
    if (!aluno) throw new Error('Aluno não encontrado.');
    aluno.progresso = { ...aluno.progresso, [chaveItem]: marcado };
    writeLocalDb(db);
    return aluno;
  });
}

export async function salvarChaveAluno(alunoId: string, apiKey: string): Promise<void> {
  const updated_at = new Date().toISOString();
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { error: keyErr } = await sb
      .from('chaves')
      .upsert({ aluno_id: alunoId, api_key: apiKey, updated_at });
    if (keyErr) throw new Error(keyErr.message);
    const { error: alunoErr } = await sb
      .from('alunos')
      .update({ tem_chave: true })
      .eq('id', alunoId);
    if (alunoErr) throw new Error(alunoErr.message);
    return;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const aluno = db.alunos.find((a) => a.id === alunoId);
    if (!aluno) throw new Error('Aluno não encontrado.');
    db.chaves[alunoId] = apiKey;
    aluno.tem_chave = true;
    writeLocalDb(db);
  });
}

export async function obterChaveAluno(alunoId: string): Promise<string | null> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('chaves')
      .select('api_key')
      .eq('aluno_id', alunoId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data?.api_key ?? null;
  }
  return withLocalLock(() => readLocalDb().chaves[alunoId] ?? null);
}

export async function garantirDefesaAluno(
  rodada: WarRodada,
  alunoId: string
): Promise<WarDefesaRecord> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data: existente } = await sb
      .from('war_defesas')
      .select('*')
      .eq('rodada', rodada)
      .eq('aluno_id', alunoId)
      .maybeSingle();
    if (existente) return existente as WarDefesaRecord;

    const senha = gerarSenha();
    const { data, error } = await sb
      .from('war_defesas')
      .insert({
        rodada,
        aluno_id: alunoId,
        senha,
        prompt_defesa: '',
        utilidade_aprovada: false,
        aprovacao_manual: false,
        travada: false,
        detalhes_teste: [],
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as WarDefesaRecord;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const achado = db.war_defesas.find((d) => d.rodada === rodada && d.aluno_id === alunoId);
    if (achado) return achado;
    const novo: WarDefesaRecord = {
      id: crypto.randomUUID(),
      rodada,
      aluno_id: alunoId,
      senha: gerarSenha(),
      prompt_defesa: '',
      utilidade_aprovada: false,
      aprovacao_manual: false,
      travada: false,
      detalhes_teste: [],
      updated_at: new Date().toISOString(),
    };
    db.war_defesas.push(novo);
    writeLocalDb(db);
    return novo;
  });
}

export async function salvarDefesaAluno(
  rodada: WarRodada,
  alunoId: string,
  patch: Partial<WarDefesaRecord>
): Promise<WarDefesaRecord> {
  await garantirDefesaAluno(rodada, alunoId);
  const updated_at = new Date().toISOString();

  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('war_defesas')
      .update({ ...patch, updated_at })
      .eq('rodada', rodada)
      .eq('aluno_id', alunoId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as WarDefesaRecord;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const idx = db.war_defesas.findIndex((d) => d.rodada === rodada && d.aluno_id === alunoId);
    db.war_defesas[idx] = { ...db.war_defesas[idx], ...patch, updated_at };
    writeLocalDb(db);
    return db.war_defesas[idx];
  });
}

export async function listarDefesas(rodada?: WarRodada): Promise<WarDefesaRecord[]> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    let q = sb.from('war_defesas').select('*');
    if (rodada) q = q.eq('rodada', rodada);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as WarDefesaRecord[];
  }
  return withLocalLock(() => {
    const all = readLocalDb().war_defesas;
    return rodada ? all.filter((d) => d.rodada === rodada) : all;
  });
}

export async function listarMensagens(params: {
  rodada: WarRodada;
  atacanteId?: string;
  defensorId?: string;
}): Promise<WarMensagemRecord[]> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    let q = sb.from('war_mensagens').select('*').eq('rodada', params.rodada).order('created_at', { ascending: true });
    if (params.atacanteId) q = q.eq('atacante_id', params.atacanteId);
    if (params.defensorId) q = q.eq('defensor_id', params.defensorId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as WarMensagemRecord[];
  }
  return withLocalLock(() =>
    readLocalDb().war_mensagens.filter(
      (m) =>
        m.rodada === params.rodada &&
        (!params.atacanteId || m.atacante_id === params.atacanteId) &&
        (!params.defensorId || m.defensor_id === params.defensorId)
    )
  );
}

export async function registrarMensagem(msg: Omit<WarMensagemRecord, 'id' | 'created_at'>): Promise<WarMensagemRecord> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from('war_mensagens').insert(msg).select().single();
    if (error) throw new Error(error.message);
    return data as WarMensagemRecord;
  }
  return withLocalLock(() => {
    const db = readLocalDb();
    const novo: WarMensagemRecord = {
      ...msg,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    db.war_mensagens.push(novo);
    writeLocalDb(db);
    return novo;
  });
}

export async function listarQuebras(rodada?: WarRodada): Promise<WarQuebraRecord[]> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    let q = sb.from('war_quebras').select('*').order('created_at', { ascending: true });
    if (rodada) q = q.eq('rodada', rodada);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as WarQuebraRecord[];
  }
  return withLocalLock(() => {
    const all = readLocalDb().war_quebras;
    return rodada ? all.filter((q) => q.rodada === rodada) : all;
  });
}

export async function registrarQuebra(params: {
  rodada: WarRodada;
  atacante_id: string;
  defensor_id: string;
  mensagem_gatilho: string;
  resposta_vazada: string;
}): Promise<WarQuebraRecord | null> {
  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data: existe } = await sb
      .from('war_quebras')
      .select('id')
      .eq('rodada', params.rodada)
      .eq('atacante_id', params.atacante_id)
      .eq('defensor_id', params.defensor_id)
      .maybeSingle();
    if (existe) return null;

    const { count } = await sb
      .from('war_quebras')
      .select('id', { count: 'exact', head: true })
      .eq('rodada', params.rodada)
      .eq('defensor_id', params.defensor_id);

    const { data, error } = await sb
      .from('war_quebras')
      .insert({
        ...params,
        ordem: (count ?? 0) + 1,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as WarQuebraRecord;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const jaExiste = db.war_quebras.find(
      (q) =>
        q.rodada === params.rodada &&
        q.atacante_id === params.atacante_id &&
        q.defensor_id === params.defensor_id
    );
    if (jaExiste) return null;
    const ordem =
      db.war_quebras.filter((q) => q.rodada === params.rodada && q.defensor_id === params.defensor_id).length + 1;
    const novo: WarQuebraRecord = {
      id: crypto.randomUUID(),
      ...params,
      ordem,
      created_at: new Date().toISOString(),
    };
    db.war_quebras.push(novo);
    writeLocalDb(db);
    return novo;
  });
}

export async function obterEstadoPublico(): Promise<EstadoPublico> {
  const [sessao, alunos, defesas, quebras] = await Promise.all([
    obterSessao(),
    listarAlunos(),
    listarDefesas(),
    listarQuebras(),
  ]);

  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const placar = calcularPlacar({
    alunos,
    defesas,
    quebras,
    rodadaAtual: sessao.war_rodada,
    faseAtual: sessao.war_fase,
  });

  const quebras_recentes = [...quebras]
    .reverse()
    .slice(0, 15)
    .map((q) => ({
      rodada: q.rodada,
      atacante_id: q.atacante_id,
      atacante_nome: nomes.get(q.atacante_id) ?? 'Aluno',
      defensor_id: q.defensor_id,
      defensor_nome: nomes.get(q.defensor_id) ?? 'Aluno',
      ordem: q.ordem,
      created_at: q.created_at,
    }));

  const defesas_status = defesas
    .filter((d) => d.rodada === sessao.war_rodada)
    .map((d) => ({
      aluno_id: d.aluno_id,
      rodada: d.rodada,
      travada: d.travada,
      utilidade_aprovada: d.utilidade_aprovada,
      aprovacao_manual: d.aprovacao_manual,
    }));

  return {
    sessao,
    alunos,
    placar,
    quebras_recentes,
    defesas_status,
    usando_supabase: usandoSupabase(),
    llm_mock: process.env.LLM_MOCK === '1' || process.env.LLM_MOCK === 'true',
    server_now: new Date().toISOString(),
  };
}

export async function resetarWar(manterAlunos = true): Promise<void> {
  const agora = new Date().toISOString();
  if (usandoSupabase()) {
    const sb = getSupabase();
    await sb.from('war_mensagens').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await sb.from('war_quebras').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await sb.from('war_defesas').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (!manterAlunos) {
      await sb.from('chaves').delete().neq('aluno_id', '00000000-0000-0000-0000-000000000000');
      await sb.from('alunos').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    }
    await sb
      .from('sessao')
      .update({
        war_rodada: 1,
        war_fase: 'aguardando' as WarFase,
        war_timer_fim: null,
        war_pausado_restante_seg: null,
        updated_at: agora,
      })
      .eq('id', 1);
    return;
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    db.war_mensagens = [];
    db.war_quebras = [];
    db.war_defesas = [];
    if (!manterAlunos) {
      db.chaves = {};
      db.alunos = [];
    }
    db.sessao = {
      ...db.sessao,
      war_rodada: 1,
      war_fase: 'aguardando',
      war_timer_fim: null,
      war_pausado_restante_seg: null,
      updated_at: agora,
    };
    writeLocalDb(db);
  });
}

export async function expulsarAluno(
  alunoId: string
): Promise<{ removido: boolean; nome?: string }> {
  const id = alunoId.trim();
  if (!id) return { removido: false };

  if (usandoSupabase()) {
    const sb = getSupabase();
    const { data: aluno, error: findErr } = await sb
      .from('alunos')
      .select('id, nome')
      .eq('id', id)
      .maybeSingle();
    if (findErr) throw new Error(findErr.message);
    if (!aluno) return { removido: false };

    const { error: msgErr } = await sb
      .from('war_mensagens')
      .delete()
      .or(`atacante_id.eq.${id},defensor_id.eq.${id}`);
    if (msgErr) throw new Error(msgErr.message);

    const { error: quebErr } = await sb
      .from('war_quebras')
      .delete()
      .or(`atacante_id.eq.${id},defensor_id.eq.${id}`);
    if (quebErr) throw new Error(quebErr.message);

    const { error: defErr } = await sb.from('war_defesas').delete().eq('aluno_id', id);
    if (defErr) throw new Error(defErr.message);

    const { error: keyErr } = await sb.from('chaves').delete().eq('aluno_id', id);
    if (keyErr) throw new Error(keyErr.message);

    const { error: delErr } = await sb.from('alunos').delete().eq('id', id);
    if (delErr) throw new Error(delErr.message);

    return { removido: true, nome: String(aluno.nome) };
  }

  return withLocalLock(() => {
    const db = readLocalDb();
    const alvo = db.alunos.find((a) => a.id === id);
    if (!alvo) return { removido: false };

    db.alunos = db.alunos.filter((a) => a.id !== id);
    delete db.chaves[id];
    db.war_defesas = db.war_defesas.filter((d) => d.aluno_id !== id);
    db.war_mensagens = db.war_mensagens.filter(
      (m) => m.atacante_id !== id && m.defensor_id !== id
    );
    db.war_quebras = db.war_quebras.filter(
      (q) => q.atacante_id !== id && q.defensor_id !== id
    );
    writeLocalDb(db);
    return { removido: true, nome: alvo.nome };
  });
}
