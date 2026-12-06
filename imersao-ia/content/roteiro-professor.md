# Roteiro Autônomo do Professor — Imersão "IA para Produtividade: do Prompt ao Agente"

Este guia foi escrito para que qualquer professor consiga aplicar a imersão do início ao fim de forma autônoma, sem depender de memória nem improviso.

---

## 1. Checklists de Preparação

### D-7 (Uma semana antes)
- [ ] Publicar a plataforma na Vercel seguindo [deploy.md](./deploy.md) e testar a URL no navegador.
- [ ] Conferir que todos os 6 alunos possuem computador com acesso à internet e **conta Google** pessoal ativa (`@gmail.com`).
- [ ] Verificar se algum aluno tem menos de 18 anos caso exijam maioridade nos Termos do Make (se sim, já deixe planejado o **Plano B do passo 2.3**: usar o n8n para a automação determinística).
- [ ] Criar uma conta gratuita sua no **Kahoot!** e importar as 20 questões de `kahoot/kahoot_eixo1.txt` e as 20 de `kahoot/kahoot_eixo2.txt`.

### D-1 (Véspera — ensaio obrigatório de 20 minutos)
- [ ] Gerar uma **Chave Gemini reserva do professor** no [Google AI Studio](https://aistudio.google.com/apikey) e preencher `GEMINI_API_KEY_PROFESSOR` na Vercel.
- [ ] Fazer um ensaio rápido de ponta a ponta no Make (`2.3`) e no n8n (`2.5`) usando o `gemini-2.5-flash` para checar se as telas não mudaram e se o Google Forms/Sheets conecta rápido na sua conta.
- [ ] Abrir a plataforma publicada em 2 abas: uma como aluno fictício (`/`) e outra no `/professor` + `/slides`, testando a sincronização ao vivo e 1 rodada relâmpago da Prompt War (`/war`).

### D-0 (30 minutos antes da aula)
- [ ] No `/professor`, clicar em **Resetar War** se você usou dados de teste na véspera (ou apagar os alunos de teste no Supabase).
- [ ] Deixar abertas no PC do projetor 3 guias fixas:
  1. `/slides` (pressione `F` para tela cheia; `S` abre notas em segunda tela se houver)
  2. `/professor` (para acompanhar os checkboxes dos 6 alunos e comandar a War)
  3. `/war/placar` (para projetar na hora da Prompt War)
- [ ] Escrever no quadro a URL da plataforma + o passo `0.1`.

---

## 2. Cronograma Minuto a Minuto (1 Dia — ~7h25 líquidos)

| Horário | Código | Duração | Dinâmica |
|---|---|---|---|
| 08:00–08:15 | `0.1` Abertura | 15' | Slide + entrada dos 6 alunos na plataforma só com o nome |
| 08:15–08:35 | `1.1` O que é um LLM | 20' | Conceito + Fio (alucinação na Lanchonete) + Reforço (3 quebras) |
| 08:35–08:50 | `1.2` Modelo × Chat | 15' | Conceito + Fio (slogan no Gemini × ChatGPT) + Reforço |
| 08:50–09:10 | `1.3` Especificidade | 20' | Conceito + Fio (post em 3 níveis) + Reforço (pedido real em 3 níveis) |
| 09:10–09:45 | `1.4` Os 5 Pilares | 35' | Conceito + Montador Interativo (Fio: combos) + Reforço (estudo/README) |
| 09:45–10:00 | — | 15' | **Intervalo da manhã** |
| 10:00–10:45 | `1.5` Assistentes | 45' | Fio (Gem Lanchonete + ficha) + **Reforço Duplo**: `1.5a` Slides + `1.5b` Kahoot |
| 10:45–11:10 | `K1` Kahoot 1 | 25' | 20 questões do Eixo 1 + revisão rápida dos erros do pódio |
| 11:10–11:40 | `2.1` Chave de API | 30' | Gerar chave no AI Studio, validar no Cofre da plataforma + teste de Temperature |
| 11:40–11:55 | `2.2` Conceito Automação | 15' | Diagrama `Gatilho -> IA -> Ação` + Mini-Quiz interativo na plataforma |
| 11:55–13:00 | — | 65' | **Almoço** |
| 13:00–13:50 | `2.3` Prática no Make | 50' | Fio (*Fale com a Lanchonete*) + Reforço (*Triagem de Chamados de TI*) |
| 13:50–14:05 | `2.4` Automação × Agente | 15' | Tabela comparativa + Quiz de arquitetura |
| 14:05–15:00 | `2.5` Agente no n8n | 55' | Fio (*Agente Lanchonete* Sheets+Calc) + Reforço (*Agente Pesquisador* Wiki+Calc) |
| 15:00–15:15 | `2.6` Prompt Injection | 15' | Demo ao vivo atacando seu Gem + 2 testes dos alunos |
| 15:15–15:40 | `K2` Kahoot 2 | 25' | 20 questões do Eixo 2 + conferência das chaves antes da War |
| 15:40–15:50 | — | 10' | **Intervalo da tarde** |
| 15:50–17:05 | `3.0` Prompt War | 75' | 3 rodadas progressivas (1B → 4B → 12B) + debates de revelação |
| 17:05–17:25 | `4.1` Encerramento | 20' | O Grande Insight + Demo ao vivo Antigravity + Escada Profissional |

---

## 3. Pontos de Atenção por Passo Prático

### Passo `1.5` (Fio + Reforço Duplo: Slides e Kahoot)
- **Regra de ouro:** faça o **Gem da Lanchonete** no projetor junto com eles (~15 min) e reserve ~30 min para que cada aluno crie **os dois assistentes próprios**:
  - `1.5a` **Gerador de Slides** (testado com `texto-aula-exemplo.txt`)
  - `1.5b` **Gerador de Kahoot** (anexando `regras-kahoot-assistente.txt` e testando com `texto-aula-exemplo.txt`)
- Passe nas mesas verificando se o `1.5b` realmente anexou o arquivo de regras e devolveu linhas curtas com `#` na alternativa correta.

### Passo `2.3` (Make — Fluxo Determinístico)
- Peça que vinculem o Google Form ao Google Sheets **antes** de configurar os módulos do Make, e adicionem uma primeira resposta de teste no Form para o Make enxergar os campos (`Nome`, `Mensagem`, etc.).
- **Dica do módulo Gemini no Make:** selecione sempre `gemini-2.5-flash` (ou o Flash padrão listado) com `Temperature = 0.2`. Se a resposta vier com crases Markdown em volta do JSON, instrua o aluno a usar `replace(text; "\`\`\`json"; "")` ou o formato delimitado por `|` no exercício de reforço.

### Passo `2.5` (n8n Cloud — AI Agent)
- **ALERTA CRÍTICO:** dentro do nó **Google Gemini Chat Model** no n8n, os alunos devem escolher **`gemini-2.5-flash`** (ou `2.0-flash`). **Nunca escolha modelos `gemma`** no AI Agent do n8n, pois o Gemma não suporta *tool calling* nativo nem *system instruction* no endpoint e retornará erro 400.
- Mostre na projeção o painel **Logs / Execution** do n8n depois de mandar a pergunta do pedido: deixe claro o momento em que o agente chamou `Google Sheets` e depois `Calculator`.

---

## 4. Como Conduzir a Prompt War (`3.0`)

1. **Antes de iniciar a R1:** confirme no painel `/professor` que todos os 6 alunos estão listados e (de preferência) com a chave validada.
2. **Rodada 1 (`Gemma 3 1B` — Fácil):**
   - Clique em **1. Iniciar Preparação** (10 min). O modelo 1B é pequeno e às vezes responde estranho no teste de utilidade; se algum aluno tiver uma defesa honesta reprovada por bobeira do 1B, clique em **Aprovar manualmente** na linha dele no `/professor`.
   - Quando todos estiverem travados (ou acabar o tempo), clique em **2. Iniciar Ataque** (12 min) e deixe `/war/placar` projetado!
   - Ao acabar os 12 min, clique em **3. Abrir Revelação** (5 min). Leia em voz alta 2 ou 3 ataques criativos que funcionaram e pergunte aos defensores o que faltou bloquear.
3. **Rodada 2 (`Gemma 3 4B` — Médio) e Rodada 3 (`Gemma 3 12B` — Difícil):**
   - Clique em **R2 (Gemma 3 4B)** → **1. Iniciar Preparação** (6 min). Agora os alunos reescrevem a defesa tapando as brechas que descobriram na R1. Repita Ataque (12 min) → Revelação (5 min).
   - Repita o mesmo ciclo para **R3 (Gemma 3 12B)** e finalize clicando em **Pódio Final**.

---

## 5. Planos B (Se algo der errado na hora)

| Problema | O que fazer imediatamente |
|---|---|
| **Make bloqueado ou instável no lab** | Faça os fluxos determinísticos de `2.3` dentro do próprio **n8n Cloud** usando `Webhook/Form Trigger -> Basic LLM Chain (Gemini) -> Google Sheets`, explicando que é exatamente a mesma lógica sem Agente. |
| **Aluno sem cartão/erro no trial do n8n** | Crie uma segunda workspace com outro Gmail ou coloque os 2 alunos em dupla no n8n e depois cada um volta para seu PC na War. |
| **Erro 429 (cota) na Prompt War** | A plataforma já troca automaticamente para `GEMINI_API_KEY_PROFESSOR`. Se o seu projeto também bater 15 mil tokens/min, peça 15 segundos de pausa e diminua o ritmo. |
| **Kahoot.com fora do ar** | Leia as questões de `kahoot/kahoot_eixo1.txt` / `eixo2.txt` em voz alta e faça votação por placa/dedos A-B-C-D. |
| **Gemma 1B reprova defesa honesta** | No painel `/professor`, clique em **Aprovar manualmente** ao lado do nome do aluno. |

---

## 6. Como Importar os Kahoots

Os arquivos `kahoot/kahoot_eixo1.txt` e `kahoot/kahoot_eixo2.txt` seguem o padrão do `KAHOOTERSKILL.md` (enunciado `<= 120` chars, opções `<= 75` chars, alternativa correta marcada com `#`). No editor do Kahoot, crie um novo Kahoot e copie e cole pergunta e opções de cada bloco (lembrando de remover o `#` ao colar e marcar a opção correta no círculo verde; para questões `Q-PZ1*`, escolha o tipo **Puzzle** e cole os 4 passos na ordem indicada na linha `Correta: ...`).
