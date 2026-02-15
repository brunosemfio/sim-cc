# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Projeto: Simulador de Agentes Autônomos (Estilo The Sims)

## 1. Visão Geral do Sistema
O objetivo é desenvolver um motor de simulação onde personagens (Sims) são agentes autônomos controlados por um LLM. O comportamento, tomada de decisão e interação com o ambiente ocorrem através de chamadas de ferramentas (*Function Calling* / *Tools*).

## 2. Regras de Ouro da Arquitetura
- **O Jogo é a Fonte da Verdade:** O LLM não decide o estado do mundo, ele apenas *tenta* executar ações. O motor do jogo valida e atualiza o estado (ex: se o LLM tentar "abrir a porta", o motor do jogo verifica se a porta está trancada antes de retornar o sucesso ou falha para o agente).
- **Tools Dinâmicas (Mapeamento de Contexto):** O LLM NUNCA deve receber a lista completa de todas as ações possíveis do jogo. O sistema deve filtrar e injetar no prompt apenas as *tools* disponíveis para o cômodo em que o Sim se encontra no momento, além de ações globais (como mover-se e pensar).
- **Tratamento de Alucinações (Graceful Degradation):** É esperado que o LLM erre parâmetros de ferramentas ou tente inventar ações. O código deve ter blocos `try/catch` robustos nas execuções de tools. Se uma tool falhar, o motor deve retornar a mensagem de erro formatada de volta para o LLM tentar novamente (ex: "Erro: Objeto não encontrado neste cômodo").

## 3. O Loop do Agente (Workflow Principal)
Para cada turno do Sim, o código deve executar o seguinte fluxo:
1. **Percepção:** Coletar o estado atual (Qual cômodo? Quem está lá? Quais objetos interativos?).
2. **Memória:** Recuperar memórias recentes (Buffer) e memórias relevantes do banco de dados vetorial baseadas no contexto atual.
3. **Prompting:** Montar o *System Prompt* contendo: Personalidade + Memórias + Contexto Atual.
4. **Decisão:** Chamar a API do LLM fornecendo o prompt e as *Tools dinâmicas*.
5. **Ação:** Executar a Tool escolhida pelo LLM no estado do jogo.
6. **Atualização:** Salvar o resultado da ação na memória do Sim e atualizar o mundo.

## 4. Diretrizes de Código
- **Modularidade:** Mantenha uma separação estrita entre: 
  - `world_state` (Motor do jogo e lógica de mapa)
  - `agent_logic` (Gerenciamento de personalidade e estado do Sim)
  - `llm_client` (Interface exclusiva para chamadas de API e parse de JSON/Tools)
  - `memory_system` (Gerenciador de RAG e embeddings)
- **Economia de Tokens:** Mantenha descrições de ambiente (strings de estado) curtas e diretas. Use IDs ou enums claros para objetos e cômodos.
- **Testabilidade:** Crie o núcleo do motor de forma que seja possível rodar turnos de simulação sem interface gráfica, apenas no terminal, para validar o comportamento do LLM.

## 5. Instruções para o Claude Code
Ao implementar novas funcionalidades, siga este roteiro de prioridades:
1. Garanta que a estrutura de dados base (`Room`, `Sim`, `Object`) esteja bem tipada.
2. Implemente mocks do LLM primeiro, testando o fluxo de dados do "motor do jogo" antes de conectar a API real.
3. Foque em criar uma interface de ferramentas (*Function Registry*) que seja facilmente extensível, onde cada ferramenta tenha sua própria função de validação antes da execução.

## 6. Comandos de Desenvolvimento
- **Build:** `npm run build` - Compila o projeto TypeScript para JavaScript
- **Run:** `npm run dev` - Executa a simulação no terminal
- **Lint:** `npm run lint` - Verifica código com ESLint

## 7. Configuração
- **LLM:** Ollama com modelo `minimax-m2.5:cloud` (configurável em `src/llm_client/index.ts`)
- **Vector DB:** ChromaDB (opcional, fallback para memória em memória)
- **Docker para ChromaDB:** `docker run -p 8000:8000 chromadb/chroma`

## 8. Estrutura de Arquivos
```
src/
├── index.ts              # Ponto de entrada
├── types/                # Interfaces e tipos TypeScript
├── world_state/          # Motor de jogo (rooms, objects, validation)
├── agent_logic/          # Loop do agente e personalidade
├── llm_client/           # Cliente Ollama + Mock para testes
└── memory_system/        # ChromaDB para RAG (opcional)
```
