import type { Passo } from './types';

export function obterChavesProgressoDoPasso(passo: Passo): string[] {
  const chaves = [`${passo.codigo}:fio`];
  for (const r of passo.reforcoItens) {
    chaves.push(`${passo.codigo}:${r.id}`);
  }
  return chaves;
}

export function listarTodasChavesProgresso(passos: Passo[]): string[] {
  return passos.flatMap(obterChavesProgressoDoPasso);
}

export function passoConcluido(passo: Passo, progresso: Record<string, boolean>): boolean {
  const chaves = obterChavesProgressoDoPasso(passo);
  return chaves.every((k) => Boolean(progresso[k]));
}
