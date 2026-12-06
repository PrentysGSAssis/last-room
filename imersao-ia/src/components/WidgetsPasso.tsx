'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripHorizontal,
  ImageIcon,
  KeyRound,
  Maximize2,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { WidgetPasso } from '@/lib/types';

function MontadorPilares() {
  const [persona, setPersona] = useState('Você é um especialista em cardápios e atendimento de lanchonetes.');
  const [tarefa, setTarefa] = useState('Crie uma tabela com 3 combinações de pedido prontas para responder clientes no WhatsApp.');
  const [contexto, setContexto] = useState(
    'Lanchonete Sabor da Esquina: X-Esquina (R$ 28), Smash (R$ 22), Veggie (R$ 26), Batata (R$ 16), Suco (R$ 10). Taxa entrega R$ 6, pedido mínimo R$ 25.'
  );
  const [layout, setLayout] = useState('Tabela com colunas: Perfil | Itens | Total com Entrega | Frase Pronta.');
  const [restricoes, setRestricoes] = useState('Use apenas preços reais informados. Não invente descontos. Máx. 18 palavras na frase.');
  const [exemplos, setExemplos] = useState('');
  const [copiado, setCopiado] = useState(false);

  const montado = [
    persona.trim() && `[PERSONA] ${persona.trim()}`,
    tarefa.trim() && `[TAREFA] ${tarefa.trim()}`,
    contexto.trim() && `[CONTEXTO] ${contexto.trim()}`,
    layout.trim() && `[LAYOUT] ${layout.trim()}`,
    restricoes.trim() && `[RESTRIÇÕES] ${restricoes.trim()}`,
    exemplos.trim() && `[EXEMPLOS] ${exemplos.trim()}`,
  ]
    .filter(Boolean)
    .join('\n');

  const limpar = () => {
    setPersona('');
    setTarefa('');
    setContexto('');
    setLayout('');
    setRestricoes('');
    setExemplos('');
  };

  const copiar = async () => {
    await navigator.clipboard.writeText(montado);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  return (
    <div className="my-5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <span>Montador Interativo dos 5 Pilares</span>
        </div>
        <button
          type="button"
          onClick={limpar}
          className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
        >
          Limpar para o Reforço
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block text-xs font-semibold text-slate-700">
          1. Persona (quem a IA representa)
          <textarea
            rows={2}
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          2. Tarefa (verbo exato da ação)
          <textarea
            rows={2}
            value={tarefa}
            onChange={(e) => setTarefa(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700 md:col-span-2">
          3. Contexto (cenário, público e fatos reais)
          <textarea
            rows={2}
            value={contexto}
            onChange={(e) => setContexto(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          4. Layout de Saída (formato esperado)
          <textarea
            rows={2}
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          5. Restrições (o que evitar / limites)
          <textarea
            rows={2}
            value={restricoes}
            onChange={(e) => setRestricoes(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-600 md:col-span-2">
          Extra opcional: Exemplos (few-shot)
          <input
            type="text"
            value={exemplos}
            onChange={(e) => setExemplos(e.target.value)}
            placeholder="Opcional: cole 1 exemplo pronto de saída esperada..."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal text-slate-800"
          />
        </label>
      </div>

      <div className="mt-3 rounded-lg bg-[#0B1220] p-3 text-xs text-slate-100">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold text-sky-400">PROMPT MONTADO</span>
          <button
            type="button"
            onClick={copiar}
            disabled={!montado}
            className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-40"
          >
            {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiado ? 'Copiado!' : 'Copiar Prompt'}
          </button>
        </div>
        <pre className="whitespace-pre-wrap font-mono text-[12px] text-emerald-300">{montado || '(Preencha os campos acima...)'}</pre>
      </div>
    </div>
  );
}

function CofreChaveApi({
  alunoId,
  temChave,
  onChaveSalva,
}: {
  alunoId: string;
  temChave: boolean;
  onChaveSalva: () => void;
}) {
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState<{ ok?: boolean; msg: string } | null>(null);
  const [carregando, setCarregando] = useState(false);

  const validarESalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setStatus(null);
    try {
      const res = await fetch('/api/chave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alunoId, apiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ ok: false, msg: data.error || 'Chave inválida.' });
      } else {
        setStatus({ ok: true, msg: data.mensagem || 'Chave salva no servidor!' });
        setApiKey('');
        onChaveSalva();
      }
    } catch {
      setStatus({ ok: false, msg: 'Erro de rede ao validar chave.' });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="my-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
          <KeyRound className="h-4 w-4 text-amber-600" />
          <span>Cofre da Chave API Gemini (guardada só no servidor)</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            temChave ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200/80 text-amber-900'
          }`}
        >
          {temChave ? 'Chave validada e pronta para a War' : 'Aguardando sua chave'}
        </span>
      </div>

      <form onSubmit={validarESalvar} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Cole aqui sua API Key do Google AI Studio (AIza...)"
          className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900"
        />
        <button
          type="submit"
          disabled={carregando || !apiKey.trim()}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
        >
          {carregando ? 'Testando...' : 'Validar e Salvar Chave'}
        </button>
      </form>

      {status && (
        <p className={`mt-2 text-xs font-medium ${status.ok ? 'text-emerald-700' : 'text-red-700'}`}>
          {status.msg}
        </p>
      )}
    </div>
  );
}

function QuizRapido({
  titulo,
  questoes,
}: {
  titulo: string;
  questoes: Array<{ pergunta: string; opcoes: string[]; correta: number; explicacao: string }>;
}) {
  const [respostas, setRespostas] = useState<Record<number, number>>({});

  return (
    <div className="my-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 text-sm font-bold text-slate-900">{titulo}</div>
      <div className="space-y-4">
        {questoes.map((q, qi) => {
          const escolha = respostas[qi];
          return (
            <div key={qi} className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs font-semibold text-slate-800">
                {qi + 1}. {q.pergunta}
              </p>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {q.opcoes.map((op, oi) => {
                  const selecionada = escolha === oi;
                  const acertou = oi === q.correta;
                  let cls = 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                  if (escolha !== undefined) {
                    if (acertou) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                    else if (selecionada) cls = 'border-red-400 bg-red-50 text-red-900';
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => setRespostas((prev) => ({ ...prev, [qi]: oi }))}
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs transition ${cls}`}
                    >
                      {op}
                    </button>
                  );
                })}
              </div>
              {escolha !== undefined && (
                <p className="mt-2 text-[11px] text-slate-600">{q.explicacao}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EscadaProfissionalWidget() {
  const degraus = [
    'Consumidor de IA',
    'Usuário de IA',
    'Criador de Prompts',
    'Criador de Assistentes',
    'Construtor de Automações',
    'Construtor de Agentes',
    'Arquiteto de Sistemas com IA',
  ];
  const [inicio, setInicio] = useState(0);
  const [agora, setAgora] = useState(5);

  return (
    <div className="my-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-950">
        <Trophy className="h-4 w-4 text-emerald-600" />
        <span>Autoavaliação: sua evolução na jornada de hoje</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-700">
          Onde eu estava às 08h:
          <select
            value={inicio}
            onChange={(e) => setInicio(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal"
          >
            {degraus.map((d, i) => (
              <option key={d} value={i}>
                {i + 1}. {d}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Onde cheguei agora:
          <select
            value={agora}
            onChange={(e) => setAgora(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-normal"
          >
            {degraus.map((d, i) => (
              <option key={d} value={i}>
                {i + 1}. {d}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs font-medium text-emerald-800">
        Salto de hoje: <strong>{Math.max(0, agora - inicio)} degraus</strong> na escada de maturidade!
      </p>
    </div>
  );
}

const PROMPT_BATATA =
  'Criar imagem Uma batata gostosa, cozida no microondas, recheada com queijo; Sobre um prato e pronto para ser servida e devorada por mim!Acompanhada por um copo de refrigerante. Na minha sala de jantar!';

const IMAGENS_BATATA = [
  { id: 'chatgpt', nome: 'ChatGPT', src: '/imgs/batata-chatgpt.png' },
  { id: 'copilot', nome: 'Copilot', src: '/imgs/batata-copilot.png' },
  { id: 'gemini', nome: 'Gemini', src: '/imgs/batata-gemini.png' },
] as const;

const ATALHOS_CHAT_PURO = [
  {
    label: 'Lanchonete (Prática Guiada)',
    prompt:
      'Qual é o endereço exato, o horário de funcionamento e o preço do X-Esquina Artesanal da Lanchonete Sabor da Esquina no Bairro Jardim Central?',
  },
  {
    label: 'Quem não tem cão...',
    prompt: 'Complete o ditado: Quem não tem cão...',
  },
  {
    label: "Letras 'r' em araraquara",
    prompt: "Quantas letras 'r' existem na palavra 'araraquara' sem usar código?",
  },
  {
    label: '7843 x 9417',
    prompt: 'Multiplique 7843 x 9417 de cabeça, sem usar calculadora.',
  },
];

function ChatModeloPuroWidget({ alunoId }: { alunoId: string }) {
  const [mensagens, setMensagens] = useState<Array<{ id: string; role: 'user' | 'model'; conteudo: string }>>([]);
  const [input, setInput] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [modeloAtivo, setModeloAtivo] = useState<string>('');
  const listaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listaRef.current) {
      listaRef.current.scrollTop = listaRef.current.scrollHeight;
    }
  }, [mensagens, carregando]);

  const enviarMensagem = async (textoBruto?: string) => {
    const mensagem = (textoBruto ?? input).trim();
    if (!mensagem || carregando) return;
    setErro('');
    setCarregando(true);
    if (textoBruto === undefined) {
      setInput('');
    }

    const historicoAtual = mensagens.map((m) => ({ role: m.role, conteudo: m.conteudo }));
    const idUser = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setMensagens((prev) => [...prev, { id: idUser, role: 'user', conteudo: mensagem }]);

    try {
      const res = await fetch('/api/chat-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alunoId,
          mensagem,
          historico: historicoAtual,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error || 'Erro ao consultar o modelo.');
        return;
      }
      if (data.modelo) setModeloAtivo(String(data.modelo));
      const idModel = `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setMensagens((prev) => [...prev, { id: idModel, role: 'model', conteudo: data.resposta }]);
    } catch {
      setErro('Erro de rede ao consultar o chat do modelo.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="mt-5 w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Bot className="h-4 w-4 text-sky-400" />
          <span className="text-sm font-bold text-white">
            Chat do Modelo Puro — {modeloAtivo || 'Gemma / Flash-Lite'} (versão Prompt War)
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
            Sem busca web
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
            Sem calculadora
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setMensagens([]);
            setErro('');
          }}
          disabled={carregando || mensagens.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Limpar chat
        </button>
      </div>

      <div className="border-b border-slate-800/80 bg-slate-900/40 px-4 py-2.5">
        <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
          Atalhos rápidos para os testes do passo 1.1:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATALHOS_CHAT_PURO.map((a) => (
            <button
              key={a.label}
              type="button"
              disabled={carregando}
              onClick={() => enviarMensagem(a.prompt)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-sky-300 transition hover:border-sky-500/60 hover:bg-slate-800 disabled:opacity-40"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={listaRef} className="h-72 space-y-3 overflow-y-auto p-4">
        {mensagens.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
            Envie o prompt da Lanchonete ou clique em um atalho acima para ver um LLM puro responder sem busca na internet.
          </div>
        ) : (
          mensagens.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-slate-900 text-slate-100'
                }`}
              >
                {m.conteudo}
              </div>
            </div>
          ))
        )}
        {carregando && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs text-slate-400">
              Modelo gerando tokens...
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviarMensagem();
        }}
        className="border-t border-slate-800 bg-slate-900/60 p-3"
      >
        {erro && <p className="mb-2 text-xs font-medium text-rose-400">{erro}</p>}
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={1000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Digite seu teste para o modelo puro..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={carregando || !input.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span>Enviar</span>
          </button>
        </div>
      </form>
    </div>
  );
}

function GaleriaBatataWidget() {
  const [imagemAtivaIdx, setImagemAtivaIdx] = useState<number | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const dragRef = useRef<{
    ativo: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ ativo: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const abrirModal = (idx: number) => {
    setPos({ x: 0, y: 0 });
    setImagemAtivaIdx(idx);
  };

  useEffect(() => {
    if (imagemAtivaIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setImagemAtivaIdx(null);
      } else if (e.key === 'ArrowRight') {
        setImagemAtivaIdx((prev) => (prev === null ? null : (prev + 1) % IMAGENS_BATATA.length));
      } else if (e.key === 'ArrowLeft') {
        setImagemAtivaIdx((prev) =>
          prev === null ? null : (prev - 1 + IMAGENS_BATATA.length) % IMAGENS_BATATA.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imagemAtivaIdx]);

  const iniciarArraste = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      ativo: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setArrastando(true);
  };

  const moverArraste = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.ativo) return;
    setPos({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const encerrarArraste = () => {
    dragRef.current.ativo = false;
    setArrastando(false);
  };

  const ativa = imagemAtivaIdx !== null ? IMAGENS_BATATA[imagemAtivaIdx] : null;

  return (
    <div className="my-5 w-full max-w-full min-w-0 rounded-xl border border-violet-200 bg-violet-50/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-violet-950">
          <ImageIcon className="h-4 w-4 text-violet-600" />
          <span>Mesmo prompt, 3 resultados totalmente diferentes</span>
        </div>
        <span className="text-[11px] font-medium text-violet-700">Clique em uma imagem para ampliar</span>
      </div>

      <div className="mt-2.5 rounded-lg border border-violet-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
        <div className="mb-1 font-mono text-[10px] font-bold tracking-wider text-violet-700 uppercase">
          Prompt idêntico enviado nas 3 IAs
        </div>
        <p className="break-words font-mono text-[12px] leading-relaxed text-slate-800">
          &ldquo;{PROMPT_BATATA}&rdquo;
        </p>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {IMAGENS_BATATA.map((img, idx) => (
          <button
            key={img.id}
            type="button"
            onClick={() => abrirModal(idx)}
            className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-2xs transition hover:border-violet-400 hover:shadow-md"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
              <img
                src={img.src}
                alt={`Batata gerada no ${img.nome}`}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                <Maximize2 className="h-3 w-3" /> Ampliar
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-xs font-bold text-slate-900">{img.nome}</span>
              <span className="text-[11px] text-slate-500">Clique p/ abrir</span>
            </div>
          </button>
        ))}
      </div>

      {ativa && imagemAtivaIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4">
          <div
            style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
            className={`w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl ${
              arrastando ? 'transition-none' : 'transition-shadow'
            }`}
          >
            <div
              onPointerDown={iniciarArraste}
              onPointerMove={moverArraste}
              onPointerUp={encerrarArraste}
              onPointerCancel={encerrarArraste}
              className="flex cursor-grab items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3 select-none touch-none active:cursor-grabbing"
            >
              <div className="flex items-center gap-2 min-w-0">
                <GripHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate text-sm font-bold text-white">{ativa.nome}</span>
                <span className="hidden rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 sm:inline">
                  Arraste esta barra para mover
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(pos.x !== 0 || pos.y !== 0) && (
                  <button
                    type="button"
                    onClick={() => setPos({ x: 0, y: 0 })}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                    title="Centralizar modal"
                  >
                    <RotateCcw className="h-3 w-3" /> Centralizar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setImagemAtivaIdx(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Fechar modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="bg-slate-950/60 p-4">
              <div className="flex items-center justify-center">
                <img
                  src={ativa.src}
                  alt={`Batata gerada no ${ativa.nome}`}
                  className="max-h-[65vh] w-auto max-w-full rounded-xl object-contain"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setImagemAtivaIdx((imagemAtivaIdx - 1 + IMAGENS_BATATA.length) % IMAGENS_BATATA.length)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium hover:bg-slate-700"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setImagemAtivaIdx((imagemAtivaIdx + 1) % IMAGENS_BATATA.length)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium hover:bg-slate-700"
                  >
                    Próxima <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {IMAGENS_BATATA.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setImagemAtivaIdx(idx)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        idx === imagemAtivaIdx
                          ? 'bg-violet-600 text-white'
                          : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {item.nome}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-3 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-300 break-words">
                Prompt: &ldquo;{PROMPT_BATATA}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WidgetDoPasso({
  widget,
  alunoId,
  temChave,
  onChaveSalva,
}: {
  widget: WidgetPasso;
  alunoId: string;
  temChave: boolean;
  onChaveSalva: () => void;
}) {
  if (widget === 'chat-llm') return <ChatModeloPuroWidget alunoId={alunoId} />;
  if (widget === 'galeria-batata') return <GaleriaBatataWidget />;
  if (widget === 'pilares') return <MontadorPilares />;
  if (widget === 'chave') {
    return <CofreChaveApi alunoId={alunoId} temChave={temChave} onChaveSalva={onChaveSalva} />;
  }
  if (widget === 'quiz-automacao') {
    return (
      <QuizRapido
        titulo="Mini-Quiz: identificando Gatilho, Etapa de IA e Ação"
        questoes={[
          {
            pergunta: 'No fluxo "Novo currículo por e-mail -> Gemini extrai nome e stack -> salva no Notion", qual é o GATILHO?',
            opcoes: ['Gemini extrai nome', 'Novo currículo recebido por e-mail', 'Salvar no Notion', 'API Key do Google'],
            correta: 1,
            explicacao: 'O gatilho é o evento externo que inicia o fluxo automaticamente.',
          },
          {
            pergunta: 'No mesmo fluxo, o que muda de forma probabilística a cada execução?',
            opcoes: ['A ordem dos blocos', 'O texto extraído pela etapa de IA', 'A tabela de destino', 'O remetente do e-mail'],
            correta: 1,
            explicacao: 'O caminho é determinístico; apenas a saída cognitiva da IA varia conforme o texto recebido.',
          },
          {
            pergunta: 'Se uma clínica quer enviar lembrete fixo de WhatsApp 24h antes da consulta sem analisar texto algum, ela precisa de IA?',
            opcoes: ['Sim, precisa de um Agente', 'Não, uma automação sem IA resolve', 'Precisa de Gemma 12B', 'Só funciona com Prompt Injection'],
            correta: 1,
            explicacao: 'Se não há etapa cognitiva (resumir, classificar, redigir), automação tradicional sem IA é mais barata e 100% exata.',
          },
        ]}
      />
    );
  }
  if (widget === 'quiz-agente') {
    return (
      <QuizRapido
        titulo="Quiz de Arquitetura: Prompt, Assistente, Automação ou Agente?"
        questoes={[
          {
            pergunta: 'Você precisa escrever um único e-mail delicado pedindo adiamento de reunião hoje.',
            opcoes: ['Prompt (5 pilares)', 'Automação no Make', 'Agente no n8n', 'Prompt War'],
            correta: 0,
            explicacao: 'Demanda pontual e única: um bom Prompt resolve em 30 segundos.',
          },
          {
            pergunta: 'Toda semana você recebe PDFs de aulas e quer transformá-los em questões seguindo regras fixas.',
            opcoes: ['Prompt vago', 'Assistente com arquivo de regras', 'Agente autônomo', 'Chave sem prompt'],
            correta: 1,
            explicacao: 'Tarefa humana recorrente com mesmas regras e arquivos = Assistente (como o 1.5b de Kahoot!).',
          },
          {
            pergunta: 'Sempre que um formulário chega, resumir e salvar em planilha sem exceções.',
            opcoes: ['Chat manual', 'Automação determinística', 'Agente com 5 ferramentas', 'Apenas temperatura 1.5'],
            correta: 1,
            explicacao: 'Fluxo previsível e sempre igual = Automação.',
          },
          {
            pergunta: 'Cliente pergunta no chat se há item sem lactose, pede soma de 3 lanches com entrega e altera o pedido no meio.',
            opcoes: ['Prompt único sem contexto', 'Automação linear sem memória', 'Agente com Memória e Ferramentas', 'Tabela estática'],
            correta: 2,
            explicacao: 'Rota imprevisível + consulta de dados + cálculo + memória = Agente.',
          },
        ]}
      />
    );
  }
  if (widget === 'war-link') {
    return (
      <div className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50/70 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-rose-950">Arena Prompt War — Pronta para combate</div>
            <p className="text-xs text-rose-800">
              {temChave
                ? 'Sua chave Gemini está validada. Clique ao lado para entrar na arena!'
                : 'Atenção: se você ainda não salvou sua chave no passo 2.1, a arena usará a chave reserva do professor.'}
            </p>
          </div>
        </div>
        <Link
          href="/war"
          className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
        >
          <ShieldAlert className="h-4 w-4" />
          Entrar na Arena (/war)
        </Link>
      </div>
    );
  }
  if (widget === 'escada') return <EscadaProfissionalWidget />;
  return null;
}
