// Lógica do Agente - Gerenciamento de personalidade e loop de turnos
import { Sim, PersonalityTrait, Mood, Need, TurnResult, ActionResult } from '../types/index.js';
import { worldState } from '../world_state/index.js';
import { OllamaClient } from '../llm_client/index.js';
import { MemorySystem } from '../memory_system/index.js';

export class AgentLogic {
  private llmClient: OllamaClient;
  private memorySystem: MemorySystem;
  private maxMemoryBuffer: number;

  constructor(llmClient: OllamaClient, memorySystem: MemorySystem, maxMemoryBuffer = 10) {
    this.llmClient = llmClient;
    this.memorySystem = memorySystem;
    this.maxMemoryBuffer = maxMemoryBuffer;
  }

  // Criar um novo Sim
  createSim(
    id: string,
    name: string,
    age: number,
    personality: PersonalityTrait[],
    startingRoomId = 'bedroom'
  ): Sim {
    const sim: Sim = {
      id,
      name,
      age,
      personality,
      currentRoomId: startingRoomId,
      position: { x: 1, y: 1 },
      needs: [], // será preenchido pelo worldState
      mood: 'neutral',
      inventory: [],
      relationships: new Map(),
      memoryBuffer: []
    };

    worldState.addSim(sim);
    return sim;
  }

  // Executar um turno completo
  async executeTurn(simId: string, turnNumber: number): Promise<TurnResult> {
    const sim = worldState.getSim(simId);
    if (!sim) {
      throw new Error(`Sim ${simId} não encontrado`);
    }

    // 1. Percepção
    const perception = worldState.getPerception(simId);

    // 2. Memória
    const relevantMemories = await this.memorySystem.getRelevantMemories(
      simId,
      perception,
      3
    );
    const memoryContext = this.buildMemoryContext(sim, relevantMemories);

    // 3. Montar prompt
    const systemPrompt = this.buildSystemPrompt(sim, perception, memoryContext);

    // 4. Obter tools disponíveis
    const availableTools = worldState.getAvailableTools(simId);
    const tools = this.llmClient.getToolDefinitions(availableTools);

    // 5. Decisão do LLM
    const llmResponse = await this.llmClient.generate(
      systemPrompt,
      tools
    );

    // 6. Executar ação
    const actionResult = await this.executeTool(simId, llmResponse.tool, llmResponse.parameters);

    // 7. Atualizar memória
    const memoryUpdate = this.createMemoryEntry(sim, llmResponse.tool, actionResult);
    this.updateMemoryBuffer(simId, memoryUpdate);
    await this.memorySystem.storeMemory(simId, memoryUpdate);

    // 8. Decay de necessidades
    worldState.decayNeeds(simId);

    // 9. Atualizar mood
    const updatedSim = worldState.getSim(simId);

    return {
      simId,
      turnNumber,
      perception,
      decision: {
        toolName: llmResponse.tool,
        parameters: llmResponse.parameters,
        result: actionResult,
        timestamp: Date.now()
      },
      actionResult,
      memoryUpdate
    };
  }

  private buildSystemPrompt(
    sim: Sim,
    perception: string,
    memoryContext: string
  ): string {
    const personalityDesc = this.describePersonality(sim.personality);
    const needsStatus = this.describeNeeds(sim.needs);
    const moodDesc = this.describeMood(sim.mood);

    return `Você é ${sim.name}, um Sim com ${sim.age} anos.

## Personalidade
${personalityDesc}

## Estado Emocional
${moodDesc}

## Necessidades
${needsStatus}

## Memória Recente
${memoryContext}

## Ambiente Atual
${perception}

## Instruções
- Você é um agente autônomo que controla as ações do Sim.
- Apenas execute ações que são possíveis no ambiente atual.
- Responda sempre em primeira pessoa, como se você fosse o Sim.
- Se uma ação falhar, você receberá uma mensagem de erro - use isso para tentar novamente.
- Suas ações devem fazer sentido dada sua personalidade e estado atual.
- Priorize atender necessidades que estão abaixo de 40%.
- Responda APENAS com a chamada de ferramenta apropriada em formato JSON.`;
  }

  private describePersonality(personality: PersonalityTrait[]): string {
    if (!personality || personality.length === 0) {
      return 'Uma personalidade equilibrada.';
    }

    const descriptions: string[] = [];

    for (const trait of personality) {
      let intensity = '';
      if (Math.abs(trait.value) > 70) intensity = 'muito ';
      else if (Math.abs(trait.value) > 40) intensity = 'moderadamente ';

      const direction = trait.value > 0 ? '' : 'não ';
      descriptions.push(`- ${intensity}${direction}${trait.trait}`);
    }

    return descriptions.join('\n');
  }

  private describeNeeds(needs: Need[]): string {
    const lines: string[] = [];

    for (const need of needs) {
      const emoji = this.getNeedEmoji(need.type);
      const status = need.value < 40 ? ' (precisa atender!)' : '';
      lines.push(`- ${emoji} ${need.type}: ${need.value}/100${status}`);
    }

    return lines.join('\n');
  }

  private getNeedEmoji(type: string): string {
    const emojis: Record<string, string> = {
      hunger: '🍔',
      energy: '⚡',
      hygiene: '🧼',
      bladder: '🚽',
      social: '👥',
      fun: '🎮',
      room: '🏠'
    };
    return emojis[type] || '•';
  }

  private describeMood(mood: Mood): string {
    const descriptions: Record<Mood, string> = {
      happy: 'Você está feliz e de bom humor.',
      neutral: 'Você está em um estado emocional neutro.',
      sad: 'Você está triste.',
      angry: 'Você está irritado.',
      excited: 'Você está animado!',
      bored: 'Você está entediado.',
      tired: 'Você está cansado.'
    };
    return descriptions[mood];
  }

  private buildMemoryContext(sim: Sim, relevantMemories: string[]): string {
    // Memórias recentes do buffer
    const recentMemories = sim.memoryBuffer.slice(-5).map((m, i) => `${i + 1}. ${m}`).join('\n');

    // Memórias relevantes do banco vetorial
    const longTermMemories = relevantMemories.length > 0
      ? relevantMemories.map((m, i) => `${i + 1}. ${m}`).join('\n')
      : 'Nenhuma memória de longo prazo relevante.';

    return `### Memórias Recentes
${recentMemories || 'Nenhuma memória recente.'}

### Memórias de Longo Prazo
${longTermMemories}`;
  }

  private createMemoryEntry(sim: Sim, tool: string, result: ActionResult): string {
    const timestamp = new Date().toISOString();
    const outcome = result.success ? result.message : `Falha: ${result.error}`;
    return `[${timestamp}] ${sim.name} tentou '${tool}': ${outcome}`;
  }

  private updateMemoryBuffer(simId: string, memory: string): void {
    const sim = worldState.getSim(simId);
    if (!sim) return;

    sim.memoryBuffer.push(memory);

    // Manter apenas as últimas N memórias no buffer
    if (sim.memoryBuffer.length > this.maxMemoryBuffer) {
      sim.memoryBuffer = sim.memoryBuffer.slice(-this.maxMemoryBuffer);
    }
  }

  private async executeTool(
    simId: string,
    toolName: string,
    parameters: Record<string, unknown>
  ): Promise<ActionResult> {
    try {
      switch (toolName) {
        case 'move':
          return worldState.moveSimToRoom(simId, parameters.roomId as string);

        case 'think':
          return {
            success: true,
            message: `Você está pensando: ${parameters.thought || 'Sobre a vida...'}`
          };

        case 'look_around':
          return {
            success: true,
            message: worldState.getPerception(simId)
          };

        case 'sleep':
          return worldState.useObject(simId, 'bed_1');

        case 'eat':
          return worldState.useObject(simId, 'fridge_1');

        case 'shower':
          return worldState.useObject(simId, 'shower_1');

        case 'use_toilet':
          return worldState.useObject(simId, 'toilet_1');

        case 'watch_tv':
          return worldState.useObject(simId, 'tv_1');

        case 'open_door':
        case 'close_door':
          const sim = worldState.getSim(simId);
          if (!sim) {
            return { success: false, error: 'Sim não encontrado' };
          }
          const room = worldState.getRoom(sim.currentRoomId);
          const door = room?.objects.find(o => o.type === 'door');
          if (!door) {
            return { success: false, error: 'Nenhuma porta neste cômodo' };
          }
          return worldState.toggleDoor(door.id, simId);

        case 'interact':
          return worldState.useObject(simId, parameters.objectId as string);

        case 'inventory':
          const simWithInventory = worldState.getSim(simId);
          return {
            success: true,
            message: `Inventário: ${simWithInventory?.inventory.join(', ') || 'vazio'}`
          };

        default:
          return {
            success: false,
            error: `Ferramenta '${toolName}' não reconhecida. Use apenas ferramentas disponíveis.`
          };
      }
    } catch (error) {
      return {
        success: false,
        error: `Erro ao executar '${toolName}': ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  // Obter status atual do Sim
  getSimStatus(simId: string): string {
    const sim = worldState.getSim(simId);
    if (!sim) return 'Sim não encontrado';

    const room = worldState.getRoom(sim.currentRoomId);
    const needsInfo = sim.needs.map(n => `${n.type}: ${n.value}`).join(', ');

    return `
Nome: ${sim.name}
Idade: ${sim.age}
Cômodo: ${room?.name || 'desconhecido'}
Humor: ${sim.mood}
Necessidades: ${needsInfo}
`;
  }
}
