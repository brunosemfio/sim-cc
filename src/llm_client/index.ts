// Cliente LLM - Interface para Ollama com suporte a Function Calling
import Ollama from 'ollama';

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required: string[];
    };
  };
}

export interface LLMResponse {
  tool: string;
  parameters: Record<string, unknown>;
  reasoning?: string;
}

export class OllamaClient {
  private model: string;
  private baseUrl: string;

  constructor(model = 'minimax-m2.5:cloud', baseUrl = 'http://localhost:11434') {
    this.model = model;
    this.baseUrl = baseUrl;
  }

  // Obter definições de tools disponíveis
  getToolDefinitions(availableTools: string[]): ToolDefinition[] {
    const allTools: Record<string, ToolDefinition> = {
      move: {
        type: 'function',
        function: {
          name: 'move',
          description: 'Mover para outro cômodo da casa',
          parameters: {
            type: 'object',
            properties: {
              roomId: {
                type: 'string',
                enum: ['bedroom', 'kitchen', 'living_room', 'bathroom'],
                description: 'ID do cômodo de destino'
              }
            },
            required: ['roomId']
          }
        }
      },
      think: {
        type: 'function',
        function: {
          name: 'think',
          description: 'Pensar sobre algo, registrar um pensamento',
          parameters: {
            type: 'object',
            properties: {
              thought: {
                type: 'string',
                description: 'O pensamento a ser registrado'
              }
            },
            required: ['thought']
          }
        }
      },
      look_around: {
        type: 'function',
        function: {
          name: 'look_around',
          description: 'Observar o ambiente ao redor',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      sleep: {
        type: 'function',
        function: {
          name: 'sleep',
          description: 'Dormir para recuperar energia',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      eat: {
        type: 'function',
        function: {
          name: 'eat',
          description: 'Comer algo para satisfazer a fome',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      shower: {
        type: 'function',
        function: {
          name: 'shower',
          description: 'Tomar banho para melhorar a higiene',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      use_toilet: {
        type: 'function',
        function: {
          name: 'use_toilet',
          description: 'Usar o banheiro para satisfazer a necessidade',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      watch_tv: {
        type: 'function',
        function: {
          name: 'watch_tv',
          description: 'Assistir TV para se entreter',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      open_door: {
        type: 'function',
        function: {
          name: 'open_door',
          description: 'Abrir uma porta',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      close_door: {
        type: 'function',
        function: {
          name: 'close_door',
          description: 'Fechar uma porta',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      },
      interact: {
        type: 'function',
        function: {
          name: 'interact',
          description: 'Interagir com um objeto específico',
          parameters: {
            type: 'object',
            properties: {
              objectId: {
                type: 'string',
                description: 'ID do objeto com o qual interagir'
              }
            },
            required: ['objectId']
          }
        }
      },
      inventory: {
        type: 'function',
        function: {
          name: 'inventory',
          description: 'Verificar o inventário do Sim',
          parameters: {
            type: 'object',
            properties: {},
            required: []
          }
        }
      }
    };

    return availableTools
      .filter(toolName => allTools[toolName])
      .map(toolName => allTools[toolName]);
  }

  // Gerar resposta do LLM com tools
  async generate(
    systemPrompt: string,
    tools: ToolDefinition[] = []
  ): Promise<LLMResponse> {
    try {
      const messages: { role: string; content: string }[] = [
        { role: 'system', content: systemPrompt }
      ];

      // Adicionar instrução para usar tools
      const toolInstruction = tools.length > 0
        ? `\n\nVocê tem acesso às seguintes ferramentas:\n${tools.map(t => `- ${t.function.name}: ${t.function.description}`).join('\n')}\n\nresponda APENAS com uma chamada de função em formato JSON.`
        : '\n\nResponda em primeira pessoa.';

      messages.push({
        role: 'user',
        content: systemPrompt + toolInstruction
      });

      const response = await Ollama.chat({
        model: this.model,
        messages,
        tools: tools as never,
        format: 'json',
        options: {
          temperature: 0.7,
          num_ctx: 4096
        }
      });

      // Parse da resposta
      return this.parseResponse(response);
    } catch (error) {
      console.error('Erro ao chamar Ollama:', error);
      // Em caso de erro, retornar uma ação padrão
      return {
        tool: 'think',
        parameters: { thought: 'Estou tendo dificuldades para decidir o que fazer...' }
      };
    }
  }

  private parseResponse(response: { message: { tool_calls?: Array<{ function: { name: string; arguments: Record<string, unknown> } }>; content?: string } }): LLMResponse {
    const message = response.message;

    // Verificar se há tool calls
    if (message.tool_calls && message.tool_calls.length > 0) {
      const toolCall = message.tool_calls[0];
      return {
        tool: toolCall.function.name,
        parameters: toolCall.function.arguments as Record<string, unknown>
      };
    }

    // Se não há tool calls, tentar parse do conteúdo como JSON
    if (message.content) {
      try {
        const parsed = JSON.parse(message.content);
        if (parsed.tool || parsed.action) {
          return {
            tool: parsed.tool || parsed.action,
            parameters: parsed.parameters || parsed.arguments || {}
          };
        }
      } catch {
        // Se não conseguir parsear, criar thought
        return {
          tool: 'think',
          parameters: { thought: message.content }
        };
      }
    }

    // Fallback
    return {
      tool: 'think',
      parameters: { thought: 'Estou indeciso sobre o que fazer.' }
    };
  }

  // Verificar se o Ollama está disponível
  async checkConnection(): Promise<boolean> {
    try {
      const models = await Ollama.list();
      return models.models.some(m => m.name.includes(this.model.split(':')[0]));
    } catch {
      return false;
    }
  }

  // Listar modelos disponíveis
  async listModels(): Promise<string[]> {
    try {
      const models = await Ollama.list();
      return models.models.map(m => m.name);
    } catch {
      return [];
    }
  }
}
