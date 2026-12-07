'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { EstadoPublico } from './types';

let browserClient: ReturnType<typeof createClient> | null = null;

function getBrowserSupabase() {
  if (typeof window === 'undefined') return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const pubKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !pubKey) return null;
  if (!browserClient) {
    browserClient = createClient(url, pubKey);
  }
  return browserClient;
}

export function useEstadoSincronizado(pollMs = 2000) {
  const [estado, setEstado] = useState<EstadoPublico | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const recarregar = useCallback(async () => {
    try {
      const t0 = Date.now();
      const res = await fetch('/api/estado', { cache: 'no-store' });
      if (!res.ok) throw new Error('Falha ao buscar estado.');
      const data = (await res.json()) as EstadoPublico;
      const t1 = Date.now();
      const srv = Date.parse(data.server_now);
      if (Number.isFinite(srv)) {
        setClockOffsetMs(srv - Math.round((t0 + t1) / 2));
      }
      setEstado(data);
      setErro(null);
    } catch (e: any) {
      setErro(e?.message ?? 'Sem conexão');
    }
  }, []);

  useEffect(() => {
    recarregar();
    const interval = setInterval(recarregar, pollMs);

    const sb = getBrowserSupabase();
    let channel: ReturnType<NonNullable<typeof sb>['channel']> | null = null;
    if (sb) {
      channel = sb
        .channel('imersao-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sessao' }, () => recarregar())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'alunos' }, () => recarregar())
        .subscribe();
    }

    return () => {
      clearInterval(interval);
      if (channel && sb) sb.removeChannel(channel);
    };
  }, [pollMs, recarregar]);

  return { estado, erro, recarregar, clockOffsetMs };
}
