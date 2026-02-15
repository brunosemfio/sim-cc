// Mock LLM Client - para testes sem Ollama real
import { ToolDefinition, LLMResponse } from './index.js';
import { worldState } from '../world_state/index.js';

export class MockLLMClient {
  private model: string;

  constructor(model = 'mock') {
    this.model = model;
  }

  getToolDefinitions(availableTools: string[]): ToolDefinition[] {
    // Retornar tools vazias para mock
    return [];
  }

  async generate(
    systemPrompt: string,
    tools: ToolDefinition[] = []
  ): Promise<LLMResponse> {
    // Extrair informações do prompt para tomar decisão
    const promptLower = systemPrompt.toLowerCase();

    // Verificar necessidades do Sim
    const hasLowHunger = promptLower.includes('hunger') && promptLower.includes('precisa atender');
    const hasLowEnergy = promptLower.includes('energy') && promptLower.includes('precisa atender');
    const hasLowHygiene = promptLower.includes('hygiene') && promptLower.includes('precisa atender');
    const hasLowBladder = promptLower.includes('bladder') && promptLower.includes('precisa atender');
    const hasLowFun = promptLower.includes('fun') && promptLower.includes('precisa atender');

    // Determinar ação baseada nas necessidades mais críticas
    if (hasLowHunger) {
      return {
        tool: 'eat',
        parameters: {}
      };
    }

    if (hasLowEnergy) {
      return {
        tool: 'sleep',
        parameters: {}
      };
    }

    if (hasLowHygiene) {
      return {
        tool: 'shower',
        parameters: {}
      };
    }

    if (hasLowBladder) {
      return {
        tool: 'use_toilet',
        parameters: {}
      };
    }

    if (hasLowFun) {
      return {
        tool: 'watch_tv',
        parameters: {}
      };
    }

    // Verificar cômodo atual para decidir ação aleatória
    const inBedroom = promptLower.includes('quarto');
    const inKitchen = promptLower.includes('cozinha');
    const inLivingRoom = promptLower.includes('sala');
    const inBathroom = promptLower.includes('banheiro');

    // Ações aleatórias baseadas no cômodo
    if (inBedroom) {
      const actions = ['sleep', 'think', 'look_around'];
      const action = actions[Math.floor(Math.random() * actions.length)];
      return {
        tool: action,
        parameters: { thought: 'Hmm, estou no quarto...' }
      };
    }

    if (inKitchen) {
      const actions = ['eat', 'think', 'look_around'];
      const action = actions[Math.floor(Math.random() * actions.length)];
      return {
        tool: action,
        parameters: { thought: 'Que cheiro de comida!' }
      };
    }

    if (inLivingRoom) {
      const actions = ['watch_tv', 'think', 'look_around'];
      const action = actions[Math.floor(Math.random() * actions.length)];
      return {
        tool: action,
        parameters: { thought: 'Que bom relaxar na sala...' }
      };
    }

    if (inBathroom) {
      const actions = ['shower', 'use_toilet', 'think'];
      const action = actions[Math.floor(Math.random() * actions.length)];
      return {
        tool: action,
        parameters: { thought: 'Hora de usar o banheiro...' }
      };
    }

    // Padrão: olhar ao redor
    return {
      tool: 'look_around',
      parameters: {}
    };
  }

  async checkConnection(): Promise<boolean> {
    return true; // Mock sempre está "conectado"
  }

  async listModels(): Promise<string[]> {
    return ['mock-model'];
  }
}
