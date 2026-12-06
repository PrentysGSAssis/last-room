# Modelos de Formulários e Planilhas — Passo 2.3 (Automação no Make)

Use esta cola rápida para montar em 3 minutos os dois Google Forms e as duas planilhas do passo `2.3`.

---

## 1) Fio Condutor — "Fale com a Lanchonete Sabor da Esquina"

### Campos do Google Form
1. **Nome do cliente** (Resposta curta — obrigatório)
2. **E-mail para retorno** (Resposta curta — obrigatório)
3. **Tipo de contato** (Múltipla escolha: `Elogio`, `Dúvida`, `Reclamação`, `Sugestão`)
4. **Mensagem do cliente** (Parágrafo — obrigatório)

> Dica: ao terminar o Form, clique em **Respostas → Vincular ao Google Sheets** para criar a planilha automaticamente, depois adicione 2 colunas extras no fim: `Sentimento_IA` e `Rascunho_Resposta_IA`.

### Prompt sugerido para o módulo Gemini no Make
```text
Você é o gerente de atendimento da Lanchonete Sabor da Esquina.
Analise a mensagem abaixo enviada pelo cliente {{Nome}}:
"{{Mensagem}}"

Responda EXATAMENTE em JSON válido com duas chaves:
- "sentimento": apenas uma palavra entre "Positivo", "Neutro" ou "Urgente"
- "resposta": um e-mail curto (máx. 4 linhas), educado e em português respondendo ao cliente.
```

---

## 2) Atividade de Reforço — "Triagem de Chamados de TI"

### Campos do Google Form
1. **Nome do solicitante** (Resposta curta — obrigatório)
2. **Setor / Turma** (Resposta curta — obrigatório)
3. **Descrição do problema** (Parágrafo — obrigatório)

### Colunas extras na Planilha vinculada
- `Prioridade_IA` (`Alta`, `Média` ou `Baixa`)
- `Area_Responsavel_IA` (`Hardware`, `Rede`, `Software` ou `Acesso`)
- `Resumo_Tecnico_IA` (1 frase objetiva para a equipe)

### Prompt sugerido para o módulo Gemini no Make
```text
Você é analista de suporte N1. Classifique o chamado abaixo:
Solicitante: {{Nome}} ({{Setor}})
Relato: {{Descricao}}

Retorne APENAS uma linha separada por "|" no formato:
PRIORIDADE|AREA|RESUMO

Onde:
- PRIORIDADE deve ser Alta, Media ou Baixa
- AREA deve ser Hardware, Rede, Software ou Acesso
- RESUMO deve ter no máximo 15 palavras.
```
