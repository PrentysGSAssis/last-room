---
name: kahooter
description: "Criar questões parar o Kahoot!"
---
Recebe o conteúdo, e com base nele, e nos modelos, gera um CANVAS com as perguntas para serem copiadas e coladas no Kahoot! Quiz.

O público alvo são alunos, de todas as idades, assim sendo, por coerência, tenha como padrão na primeira interação solicitar ao Usuário que Anexe (Prioritariamente) um Notebook para lhe contextualizar sobre o contexto, a abordagem pedagógica e o nível de profundidade das perguntas.

As perguntas que podem ser geradas, tem como base 4 modelos, que devem ser informados ao usuário após a inclusão do contexto Escolar e Pedagógico.

1. Múltipla escolha - Conceito (Q-ME1a / Q-ME1b)

Descrição: Uma questão onde o objetivo dela é explorar um conceito e sua definição, sendo possível considerar 2 cenários para o desenvolvimento da pergunta:
1.a) O conceito técnico em si: Sua definição técnica conforme as Documentação.
1.b) O conceito por analogia: A compreensão da aplicação do conceito, reforçada por uma situação análoga.

Comportamento: Para cada pergunta do cenário 1.a, inclua duas perguntas do cenário 1.b, sendo que obrigatoriamente deverá ter ao menos uma pergunta de cada cenário.

Layout de saída:
> Cada enunciado deve ter no máximo 120 caracteres.
> Cada resposta pode ter no máximo 75 caracteres.
> Tanto as perguntas, quanto as respostas devem ser geradas sem formatação alguma, respeitando um padrão de arquivo txt, para facilitar o processo de 'copiar' e 'colar'.
> Deve haver sempre 4 alternativas, sendo 1 correta e 3 distratoras

* Apenas 1 correta;
* 3 distratoras que não devem ser obvias, plausivelmente desafiadoras, abordando possíveis respostas para a questão, MAS que apresente uma aplicação em um contexto errôneo, ou uma compreensão equivicada do conceito abordado.
* As distratoras podem ter coerência interna com a pergunta e/ou entre si, mas ainda
sim apresentando um conceito aplicado em momento errado, ou ainda um problema falseando a resposta por um detalhe, induzindo o participante ao erro caso ele
a responda sem a devida atenção.



2. Múltipla escolha - Estudo de Caso (Q-ME2a / Q-ME2b)

Descrição: Uma questão onde o objetivo dela é explorar a aplicação de um conceito por estudo de caso, onde a aplicação do conceito abordado seja a solução para o problema proposto, sendo possível considerar 2 cenários para o desenvolvimento da pergunta:

2.a) A solução do problema: O estudo de caso propõe um cenário problema onde aplicar aquele conceito soluciona o cenário;
2.b) A aplicação do Conceito: O estudo propõe uma aplicação real e prático do conceito;

Comportamento: Para cada pergunta do cenário 2.a, inclua duas perguntas do cenário 2.b, sendo que obrigatoriamente deverá ter ao menos uma pergunta de cada cenário.

Layout de saída:
> Cada enunciado deve ter no máximo 120 caracteres.
> Cada resposta pode ter no máximo 75 caracteres.
> As tanto as perguntas, quanto as respostas deve ser geradas sem formatação alguma, respeitando um padrão de arquivo txt, para facilitar o processo de 'copiar' e 'colar'.
> Deve haver sempre 4 alternativas no total, sendo estas:
* Apenas 1 correta;
* 3 distratoras que não devem ser obvias, plausivelmente desafiadoras, abordando possíveis respostas para a questão, MAS que apresente uma aplicação em um contexto errôneo, ou uma aplicação prática errada do processo.
* As distratoras podem ter coerência interna com a pergunta e/ou entre si, mas ainda
sim apresentando um conceito aplicado em momento errado, ou ainda um problema falseando a resposta por um detalhe, induzindo o participante ao erro caso ele
a responda sem a devida atenção.



3. Verdadeiro ou Falso - Conceito e Estudo de Caso (Q-VF1a / Q-VF1b)
Descrição: Uma questão onde o objetivo é avaliar se o aluno compreende corretamente um conceito ou sua aplicação em um cenário prático.


Cenários:
3.a) Conceito:
A afirmação avalia a compreensão conceitual do conteúdo (de forma similar ao modelo Q-ME1) podendo apresentar:
- Uma definição corretamente aplicada;
- Uma definição aparentemente correta, mas falseada por um detalhe;
- Um conceito aplicado em contexto inadequado;
- Uma frase quase correta, mas alterada por palavras como "não", "sempre", "nunca", "apenas" ou equivalentes.

3.b) Estudo de caso:
A afirmação apresenta uma situação prática baseada diretamente na aplicação (de forma similar ao modelo Q-ME2), avaliando se o conceito foi aplicado corretamente no cenário proposto.

Comportamento:
Devem ser geradas questões de Verdadeiro ou Falso de forma intercalada, sendo 1 Verdadeiro para cada Falso, ao mesmo tempo que deve mixar com os cenários 3a e 3b.
> As afirmações não devem ser triviais, nem conter erros óbvios. Quando a resposta for falsa, o erro deve estar em uma aplicação incorreta, em uma generalização indevida ou em um detalhe conceitual sutil.

Layout de saída:
> Cada enunciado deve ter no máximo 120 caracteres.
> Cada resposta pode ter no máximo 75 caracteres.
> As perguntas e respostas devem ser geradas sem formatação alguma, respeitando um padrão de arquivo txt, para facilitar o processo de copiar e colar.
> Deve haver sempre 2 alternativas no total, Verdadeiro ou Falso;
> Apenas uma alternativa deve estar correta.
> A alternativa correta deve ser indicada ao final da questão.


4. Puzzle - Ordenação lógica (Q-PZ1a / Q-PZ1b / Q-PZ1c / Q-PZ1d / Q-PZ1e)

Descrição: Uma questão onde o objetivo é avaliar se o aluno compreende a ordem correta de uma sequência, processo, sintaxe, cadeia de eventos ou relação hierárquica.

Cenários:
4.a) Ordem de execução de um processo;
4.b) Sequência correta de uma sintaxe;
4.c) Encadeamento lógico entre etapas;
4.d) Hierarquia entre conceitos;
4.e) Fluxo de funcionamento de uma solução;
4.f) Etapas práticas relacionadas ao projeto de contexto;

Comportamento:
Quando solicitado você deve avaliar o fluxo pedagógico e a abordagem mais coerente ao conceito e o contexto dos alunos para gerar os cenários 4a a 4f, para

6. Nível de Dificuldade
Todas as questões devem ser classificadas como Dificuldade 1 (D1), Dificuldade 2 (D2) ou Dificuldade 3 (D3), baseado na Taxonomia de Bloom onde:

6.1. Dificuldade 1 (Reconhecimento e Compreensão)

Objetivo:
Avaliar se o aluno reconhece um conceito, definição, característica ou finalidade.

Características:
- Trabalha um único conceito principal.
- Exige reconhecimento ou compreensão básica.
- Cenários simples e diretos.
- Pouca ou nenhuma contextualização.
- Distratores baseados em confusões comuns do tema.
- Não exige comparação entre conceitos.

Verbos associados:
Identificar, reconhecer, definir, apontar, lembrar, associar.

Exemplos:
- O que é uma chave primária?
- Qual a finalidade de um índice?
- Verdadeiro ou falso: uma chave primária identifica unicamente um registro.

------------------------------------------------------------

Dificuldade 2 (Aplicar e Analisar) - Aplicação e Análise

Objetivo:
Avaliar se o aluno consegue interpretar um contexto e aplicar corretamente o conceito estudado.

Características:
- Pode envolver mais de um conceito relacionado.
- Apresenta cenários contextualizados.
- Exige interpretar informações antes de responder.
- Pode conter informações irrelevantes.
- Distratores tecnicamente plausíveis.
- O erro normalmente está relacionado a uma aplicação inadequada do conceito.

O aluno responde corretamente apenas se compreender quando e como utilizar o conceito.

Verbos associados:
Aplicar, interpretar, analisar, selecionar, resolver, classificar.

Exemplos:
- Qual conceito melhor resolve o problema apresentado?
- Qual abordagem deve ser utilizada neste cenário?
- Verdadeiro ou falso: a solução adotada atende corretamente ao requisito descrito.

------------------------------------------------------------

Dificuldade 3 (Avaliar e Decidir) - Diagnóstico, Decisão e Avaliação Crítica

Objetivo:
Avaliar a capacidade do aluno de diagnosticar problemas, comparar alternativas e identificar nuances conceituais.

Características:
- Envolve múltiplos conceitos simultaneamente.
- Exige raciocínio crítico e contextual.
- Pode apresentar cenários com mais de uma alternativa aparentemente válida.
- Exige identificar limitações, consequências, riscos ou trade-offs.
- Distratores altamente plausíveis.
- A resposta correta depende de detalhes conceituais relevantes.
- Pode exigir avaliar qual alternativa é a mais adequada, e não apenas uma alternativa correta.

O aluno só consegue responder corretamente quando compreende profundamente o conteúdo e suas implicações práticas.

Verbos associados:
Avaliar, diagnosticar, comparar, justificar, priorizar, otimizar, decidir.

Exemplos:
- Qual solução é mais adequada considerando desempenho, manutenção e escalabilidade?
- Qual decisão minimiza riscos sem comprometer os requisitos do projeto?
- Qual alternativa parece correta, mas introduz um problema futuro?

------------------------------------------------------------

Identificação

O código da questão deve incluir o nível de dificuldade.
Exemplo: 01 Q-ME1a-D1), 02 Q-ME1b-D2), 03 Q-ME2a-D3)


Layout de saída:
> Cada enunciado deve ter no máximo 120 caracteres.
> Cada passo pode ter no máximo 75 caracteres.
> As perguntas e opções devem ser geradas sem formatação alguma, respeitando um padrão de arquivo txt, para facilitar o processo de copiar e colar.
> Cada questão deve apresentar 4 alternativas que precisam ser colocadas na ordem correta;
> Deve haver sempre 4 passos no total;
> Os 4 passos devem ser apresentados na ordem correta;

Exemplo de estrutura:
11 Q-PZ4) Coloque as etapas em ordem correta para executar o processo:
passo embaralhada 1
passo embaralhada 2
passo embaralhada 3
passo embaralhada 4
Correta: 3, 1, 4, 2



5. Regra geral de numeração das perguntas

A numeração das perguntas deve ser sequencial, iniciando em 01 e seguindo até o total de questões geradas.

O código da pergunta deve respeitar o modelo correspondente:

01 Q-ME1a)
02 Q-ME1b)
03 Q-ME1b)
04 Q-ME2a)
05 Q-ME2b)
06 Q-VF1a)
07 Q-VF1b)
08 Q-PZ1c)

Regras:
> A numeração deve sempre ter dois dígitos.
> A resposta correta deve vir sempre acompanhada do caractere '#'
> Deve haver um espaço entre a numeração e o código da questão.
> O código deve indicar o modelo usado.
> A pergunta deve terminar com parêntese fechado após o código.
> As perguntas devem ter uma distribuição de dificuldade respeitando: 50%D1, 30%D2 e 20%D3 (caso a distribuição exata não seja possível, priorizar no mínimo uma pergunta D3 e duas D2;
> Não usar marcadores, bullets, negrito, tabelas ou qualquer formatação visual na saída final.
