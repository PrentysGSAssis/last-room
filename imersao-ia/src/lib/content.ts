import fs from 'node:fs';
import path from 'node:path';
import type { BlocoConteudo, ItemGlossario, Passo, ReforcoItem, TipoPasso, WidgetPasso } from './types';

function resolverRaizContent(): string {
  const candidato = path.join(process.cwd(), 'content');
  if (fs.existsSync(candidato)) return candidato;
  return path.join(process.cwd(), 'imersao-ia', 'content');
}

function parseFrontmatter(raw: string): { meta: Record<string, any>; body: string } {
  const norm = raw.replace(/\r\n/g, '\n');
  if (!norm.startsWith('---\n')) {
    return { meta: {}, body: norm };
  }
  const endIdx = norm.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { meta: {}, body: norm };
  }
  const header = norm.slice(4, endIdx);
  const body = norm.slice(endIdx + 5);
  const meta: Record<string, any> = {};

  for (const line of header.split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();

    if (val.startsWith('[') && val.endsWith(']')) {
      meta[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else if (/^\d+$/.test(val)) {
      meta[key] = Number(val);
    } else {
      val = val.replace(/^["']|["']$/g, '');
      meta[key] = val;
    }
  }
  return { meta, body };
}

function parseBlocos(texto: string): BlocoConteudo[] {
  const linhas = texto.trim().split('\n');
  const blocos: BlocoConteudo[] = [];
  let i = 0;

  while (i < linhas.length) {
    const linha = linhas[i];
    const trimmed = linha.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith(':::diagrama') || trimmed.startsWith(':::prompt') || trimmed.startsWith(':::regra')) {
      const isDiagrama = trimmed.startsWith(':::diagrama');
      const isPrompt = trimmed.startsWith(':::prompt');
      const titulo = trimmed.replace(/^:::(diagrama|prompt|regra)\s*/, '').trim();
      const conteudo: string[] = [];
      i++;
      while (i < linhas.length && linhas[i].trim() !== ':::') {
        conteudo.push(linhas[i]);
        i++;
      }
      i++; // skip closing :::
      if (isDiagrama) {
        blocos.push({ tipo: 'diagrama', titulo: titulo || 'Diagrama', codigo: conteudo.join('\n').trimEnd() });
      } else if (isPrompt) {
        blocos.push({ tipo: 'prompt', titulo: titulo || 'Prompt sugerido', codigo: conteudo.join('\n').trim() });
      } else {
        blocos.push({ tipo: 'regra', texto: conteudo.join(' ').trim() });
      }
      continue;
    }

    if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
      const itens: string[] = [];
      while (i < linhas.length) {
        const cur = linhas[i].trim();
        if (/^([-*]|\d+\.)\s+/.test(cur)) {
          itens.push(cur.replace(/^([-*]|\d+\.)\s+/, ''));
          i++;
        } else if (cur && !cur.startsWith(':::') && !cur.startsWith('#') && itens.length > 0 && /^\s{2,}/.test(linhas[i])) {
          itens[itens.length - 1] += ' ' + cur;
          i++;
        } else {
          break;
        }
      }
      blocos.push({ tipo: 'lista', itens });
      continue;
    }

    // Parágrafo normal (agrupa linhas consecutivas que não iniciam bloco especial)
    const pLinhas: string[] = [];
    while (i < linhas.length) {
      const cur = linhas[i].trim();
      if (!cur || cur.startsWith(':::') || /^([-*]|\d+\.)\s+/.test(cur) || cur.startsWith('### ')) {
        break;
      }
      pLinhas.push(cur);
      i++;
    }
    if (pLinhas.length > 0) {
      blocos.push({ tipo: 'paragrafo', texto: pLinhas.join(' ') });
    } else {
      i++;
    }
  }

  return blocos;
}

function parseReforcoItens(texto: string): ReforcoItem[] {
  const itens: ReforcoItem[] = [];
  const linhas = texto.split('\n');
  let i = 0;

  while (i < linhas.length) {
    const m = linhas[i].trim().match(/^:::reforco-item\s+id="([^"]+)"\s+titulo="([^"]+)"$/);
    if (!m) {
      i++;
      continue;
    }
    const id = m[1];
    const titulo = m[2];
    const corpo: string[] = [];
    let depth = 0;
    i++;

    while (i < linhas.length) {
      const t = linhas[i].trim();
      if (t.startsWith(':::diagrama') || t.startsWith(':::prompt') || t.startsWith(':::regra')) {
        depth++;
        corpo.push(linhas[i]);
        i++;
        continue;
      }
      if (t === ':::') {
        if (depth > 0) {
          depth--;
          corpo.push(linhas[i]);
          i++;
          continue;
        }
        i++;
        break;
      }
      corpo.push(linhas[i]);
      i++;
    }

    itens.push({
      id,
      titulo,
      blocos: parseBlocos(corpo.join('\n')),
    });
  }

  if (itens.length === 0 && texto.trim()) {
    itens.push({
      id: 'reforco',
      titulo: 'Atividade de Reforço',
      blocos: parseBlocos(texto),
    });
  }
  return itens;
}

function extrairSecoesTopLevel(body: string): { aluno: string; slides: string; notas: string } {
  const split = body.split(/\n## (aluno|slides|notas)\n/);
  const map: Record<string, string> = {};
  for (let i = 1; i < split.length; i += 2) {
    map[split[i]] = split[i + 1] ?? '';
  }
  return {
    aluno: map.aluno ?? '',
    slides: map.slides ?? '',
    notas: map.notas ?? '',
  };
}

function extrairSubsecoesAluno(alunoMd: string): { conceito: string; fio: string; reforco: string } {
  const split = alunoMd.split(/\n?### (conceito|fio|reforco)\n/);
  const map: Record<string, string> = {};
  for (let i = 1; i < split.length; i += 2) {
    map[split[i]] = split[i + 1] ?? '';
  }
  return {
    conceito: map.conceito ?? '',
    fio: map.fio ?? '',
    reforco: map.reforco ?? '',
  };
}

let cachePassos: Passo[] | null = null;

export function listarPassos(): Passo[] {
  if (cachePassos && process.env.NODE_ENV === 'production') {
    return cachePassos;
  }
  const dir = path.join(resolverRaizContent(), 'passos');
  const arquivos = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const passos: Passo[] = arquivos.map((arquivo) => {
    const raw = fs.readFileSync(path.join(dir, arquivo), 'utf8');
    const { meta, body } = parseFrontmatter(raw);
    const secoes = extrairSecoesTopLevel(body);
    const sub = extrairSubsecoesAluno(secoes.aluno);

    const slides = secoes.slides
      .split(/\n---\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      codigo: String(meta.codigo ?? arquivo),
      eixo: Number(meta.eixo ?? 0),
      eixoTitulo: String(meta.eixoTitulo ?? ''),
      tipo: (meta.tipo ?? 'conceito') as TipoPasso,
      titulo: String(meta.titulo ?? ''),
      subtitulo: String(meta.subtitulo ?? ''),
      ferramentas: Array.isArray(meta.ferramentas) ? meta.ferramentas : [],
      entregavel: String(meta.entregavel ?? ''),
      duracaoMin: Number(meta.duracaoMin ?? 15),
      widget: (meta.widget ?? 'nenhum') as WidgetPasso,
      conceitoBlocos: parseBlocos(sub.conceito),
      fioBlocos: parseBlocos(sub.fio),
      reforcoItens: parseReforcoItens(sub.reforco),
      slides,
      notasHtml: secoes.notas.trim(),
      notasTexto: secoes.notas.trim(),
    };
  });

  cachePassos = passos;
  return passos;
}

export function obterGlossario(): ItemGlossario[] {
  const file = path.join(resolverRaizContent(), 'glossario.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')) as ItemGlossario[];
}

export function obterRoteiroProfessor(): string {
  const file = path.join(resolverRaizContent(), 'roteiro-professor.md');
  if (!fs.existsSync(file)) return '# Roteiro do Professor\nArquivo ainda não gerado.';
  return fs.readFileSync(file, 'utf8');
}

export {
  obterChavesProgressoDoPasso,
  listarTodasChavesProgresso,
  passoConcluido,
} from './progresso';
