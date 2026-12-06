import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const files = ['kahoot_eixo1.txt', 'kahoot_eixo2.txt'];

const PROIBIDOS = [/sheets/i, /excel/i, /copilot/i, /\*\*|\*|__|```/];
// Note: 'Google Sheets' is forbidden ONLY if mentioning native/built-in AI in Sheets.
// In Eixo 2 we connect Sheets as external tool in Make/n8n; check specific phrases instead:
const FRASES_PROIBIDAS = [
  /gemini\s+no\s+google\s+sheets/i,
  /copilot\s+no\s+excel/i,
  /ia\s+integrada\s+[àa]s\s+ferramentas/i,
  /fun[çc][ãa]o\s*=gemini/i,
  /\*\*|```/
];

function validarArquivo(nome) {
  const fullPath = path.join(__dirname, nome);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Arquivo não encontrado: ${fullPath}`);
  }
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');

  for (const rx of FRASES_PROIBIDAS) {
    if (rx.test(raw)) {
      throw new Error(`${nome}: contém expressão ou formatação proibida (${rx})`);
    }
  }

  const blocos = raw
    .trim()
    .split(/\n{2,}/)
    .map((b) => b.split('\n').map((l) => l.trimEnd()).filter(Boolean))
    .filter((b) => b.length > 0);

  const erros = [];
  if (blocos.length !== 20) {
    erros.push(`Esperadas 20 questões, encontradas ${blocos.length}.`);
  }

  const counts = {
    ME1a: 0,
    ME1b: 0,
    ME2a: 0,
    ME2b: 0,
    VF1a: 0,
    VF1b: 0,
    PZ: 0,
    D1: 0,
    D2: 0,
    D3: 0,
  };
  const vfSeq = [];

  blocos.forEach((linhas, idx) => {
    const esperadoNum = String(idx + 1).padStart(2, '0');
    const cab = linhas[0];
    if (cab.length > 120) {
      erros.push(`Q${esperadoNum}: enunciado excede 120 chars (${cab.length}): "${cab}"`);
    }

    const m = cab.match(/^(\d{2}) Q-(ME1a|ME1b|ME2a|ME2b|VF1a|VF1b|PZ1[a-f])-(D[123])\)\s+(.+)$/);
    if (!m) {
      erros.push(`Q${esperadoNum}: cabeçalho fora do padrão: "${cab}"`);
      return;
    }
    const [, num, modelo, dif] = m;
    if (num !== esperadoNum) {
      erros.push(`Q${esperadoNum}: numeração incorreta "${num}"`);
    }
    counts[dif] += 1;

    if (modelo.startsWith('PZ')) {
      counts.PZ += 1;
      if (linhas.length !== 6) {
        erros.push(`Q${num}: Puzzle deve ter 1 enunciado + 4 passos + 1 linha Correta (tem ${linhas.length}).`);
        return;
      }
      for (let i = 1; i <= 4; i++) {
        if (linhas[i].length > 75) {
          erros.push(`Q${num} passo ${i}: excede 75 chars (${linhas[i].length})`);
        }
      }
      if (!/^Correta:\s*[1-4],\s*[1-4],\s*[1-4],\s*[1-4]\s*#$/.test(linhas[5])) {
        erros.push(`Q${num}: linha Correta inválida "${linhas[5]}"`);
      } else {
        const nums = linhas[5].match(/[1-4]/g);
        if (new Set(nums).size !== 4) {
          erros.push(`Q${num}: linha Correta não contém permutação de 1..4`);
        }
      }
    } else if (modelo.startsWith('VF')) {
      counts[modelo] += 1;
      if (linhas.length !== 3) {
        erros.push(`Q${num}: VF deve ter 1 enunciado + 2 alternativas (tem ${linhas.length}).`);
        return;
      }
      const alts = linhas.slice(1);
      const marcadas = alts.filter((a) => a.includes('#'));
      if (marcadas.length !== 1) {
        erros.push(`Q${num}: VF deve ter exatamente 1 alternativa com #`);
      }
      alts.forEach((a, i) => {
        if (a.length > 75) erros.push(`Q${num} alt ${i + 1}: excede 75 chars`);
        const limpa = a.replace(/#/g, '').trim();
        if (limpa !== 'Verdadeiro' && limpa !== 'Falso') {
          erros.push(`Q${num} alt ${i + 1}: deve ser Verdadeiro ou Falso ("${a}")`);
        }
      });
      if (marcadas[0]) {
        vfSeq.push(marcadas[0].replace(/#/g, '').trim());
      }
    } else {
      counts[modelo] += 1;
      if (linhas.length !== 5) {
        erros.push(`Q${num}: ME deve ter 1 enunciado + 4 alternativas (tem ${linhas.length}).`);
        return;
      }
      const alts = linhas.slice(1);
      const marcadas = alts.filter((a) => a.includes('#'));
      if (marcadas.length !== 1) {
        erros.push(`Q${num}: ME deve ter exatamente 1 alternativa com # (encontradas ${marcadas.length})`);
      }
      alts.forEach((a, i) => {
        if (a.length > 75) {
          erros.push(`Q${num} alt ${i + 1}: excede 75 chars (${a.length}): "${a}"`);
        }
      });
    }
  });

  if (counts.ME1a !== 2 || counts.ME1b !== 4) {
    erros.push(`Mix ME1 inválido (esperado 2 ME1a e 4 ME1b, obteve ${counts.ME1a}/${counts.ME1b}).`);
  }
  if (counts.ME2a !== 2 || counts.ME2b !== 4) {
    erros.push(`Mix ME2 inválido (esperado 2 ME2a e 4 ME2b, obteve ${counts.ME2a}/${counts.ME2b}).`);
  }
  if (counts.VF1a + counts.VF1b !== 4) {
    erros.push(`Total VF inválido (esperado 4, obteve ${counts.VF1a + counts.VF1b}).`);
  }
  for (let i = 1; i < vfSeq.length; i++) {
    if (vfSeq[i] === vfSeq[i - 1]) {
      erros.push(`VF não intercalado: ${vfSeq.join(', ')}`);
      break;
    }
  }
  if (counts.PZ !== 4) {
    erros.push(`Total PZ inválido (esperado 4, obteve ${counts.PZ}).`);
  }
  if (counts.D1 !== 10 || counts.D2 !== 6 || counts.D3 !== 4) {
    erros.push(`Distribuição D1/D2/D3 inválida (esperado 10/6/4, obteve ${counts.D1}/${counts.D2}/${counts.D3}).`);
  }

  if (erros.length > 0) {
    console.error(`FALHA em ${nome}:\n- ${erros.join('\n- ')}`);
    return false;
  }
  console.log(`OK ${nome} — 20 questões validadas (D1:${counts.D1}, D2:${counts.D2}, D3:${counts.D3}, VF:[${vfSeq.join('/')}])`);
  return true;
}

const ok = files.map(validarArquivo).every(Boolean);
if (!ok) process.exit(1);
