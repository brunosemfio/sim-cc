// Ferramentas disponíveis para o agente - Registro de Tools
import { worldState } from '../world_state/index.js';
import { ActionResult, Tool } from '../types/index.js';

export interface ToolHandler {
  name: string;
  description: string;
  parameters: Tool['parameters'];
  execute: (simId: string, params: Record<string, unknown>) => ActionResult;
  validate: (simId: string, params: Record<string, unknown>) => { valid: boolean; error?: string };
}

export const globalTools: ToolHandler[] = [
  {
    name: 'move',
    description: 'Mover-se para outro cômodo',
    parameters: [
      { name: 'roomId', type: 'string', description: 'ID do cômodo de destino', required: true }
    ],
    validate: (simId, params) => {
      const roomId = params.roomId as string;
      const sim = worldState.getSim(simId);
      if (!sim) return { valid: false, error: 'Sim não encontrado' };
      const currentRoom = worldState.getRoom(sim.currentRoomId);
      if (!currentRoom) return { valid: false, error: 'Cômodo atual não encontrado' };
      if (!currentRoom.exits.includes(roomId)) {
        return { valid: false, error: `Não há saída para ${roomId}` };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.moveSimToRoom(simId, params.roomId as string);
    }
  },
  {
    name: 'think',
    description: 'Pensar sobre uma situação ou registrar um pensamento',
    parameters: [
      { name: 'thought', type: 'string', description: 'O pensamento a ser registrado', required: true }
    ],
    validate: () => ({ valid: true }),
    execute: (simId, params) => {
      const sim = worldState.getSim(simId);
      return { success: true, message: sim ? `${sim.name} pensou: "${params.thought}"` : 'Sim não encontrado' };
    }
  },
  {
    name: 'look_around',
    description: 'Observar o ambiente ao redor',
    parameters: [],
    validate: () => ({ valid: true }),
    execute: (simId) => {
      const sim = worldState.getSim(simId);
      if (!sim) return { success: false, message: '', error: 'Sim não encontrado' };
      return { success: true, message: worldState.getPerception(simId) };
    }
  },
  {
    name: 'inventory',
    description: 'Verificar o inventário',
    parameters: [],
    validate: () => ({ valid: true }),
    execute: (simId) => {
      const sim = worldState.getSim(simId);
      if (!sim) return { success: false, message: '', error: 'Sim não encontrado' };
      const items = sim.inventory.length > 0 ? sim.inventory.join(', ') : 'inventário vazio';
      return { success: true, message: `Inventário: ${items}` };
    }
  }
];

export const roomTools: ToolHandler[] = [
  {
    name: 'sleep',
    description: 'Dormir na cama',
    parameters: [
      { name: 'objectId', type: 'string', description: 'ID da cama', required: true }
    ],
    validate: (simId, params) => {
      const objectId = params.objectId as string;
      const obj = worldState.getObject(objectId);
      if (!obj) return { valid: false, error: 'Objeto não encontrado' };
      if (obj.type !== 'furniture' || !obj.properties.canSleep) {
        return { valid: false, error: 'Este objeto não é uma cama' };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.useObject(simId, params.objectId as string);
    }
  },
  {
    name: 'eat',
    description: 'Comer algo da geladeira',
    parameters: [
      { name: 'objectId', type: 'string', description: 'ID da geladeira', required: true }
    ],
    validate: (simId, params) => {
      const objectId = params.objectId as string;
      const obj = worldState.getObject(objectId);
      if (!obj) return { valid: false, error: 'Objeto não encontrado' };
      if (!objectId.includes('fridge')) {
        return { valid: false, error: 'Não há geladeira aqui' };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.useObject(simId, params.objectId as string);
    }
  },
  {
    name: 'shower',
    description: 'Tomar banho',
    parameters: [
      { name: 'objectId', type: 'string', description: 'ID do chuveiro', required: true }
    ],
    validate: (simId, params) => {
      const objectId = params.objectId as string;
      const obj = worldState.getObject(objectId);
      if (!obj) return { valid: false, error: 'Objeto não encontrado' };
      if (!objectId.includes('shower')) {
        return { valid: false, error: 'Não há chuveiro aqui' };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.useObject(simId, params.objectId as string);
    }
  },
  {
    name: 'use_toilet',
    description: 'Usar o vaso sanitário',
    parameters: [
      { name: 'objectId', type: 'string', description: 'ID do vaso sanitário', required: true }
    ],
    validate: (simId, params) => {
      const objectId = params.objectId as string;
      const obj = worldState.getObject(objectId);
      if (!obj) return { valid: false, error: 'Objeto não encontrado' };
      if (!objectId.includes('toilet')) {
        return { valid: false, error: 'Não há vaso sanitário aqui' };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.useObject(simId, params.objectId as string);
    }
  },
  {
    name: 'watch_tv',
    description: 'Assistir TV',
    parameters: [
      { name: 'objectId', type: 'string', description: 'ID da TV', required: true }
    ],
    validate: (simId, params) => {
      const objectId = params.objectId as string;
      const obj = worldState.getObject(objectId);
      if (!obj) return { valid: false, error: 'Objeto não encontrado' };
      if (!objectId.includes('tv')) {
        return { valid: false, error: 'Não há TV aqui' };
      }
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.useObject(simId, params.objectId as string);
    }
  },
  {
    name: 'open_door',
    description: 'Abrir uma porta',
    parameters: [
      { name: 'doorId', type: 'string', description: 'ID da porta', required: true }
    ],
    validate: (simId, params) => {
      const doorId = params.doorId as string;
      const door = worldState.getObject(doorId);
      if (!door || door.type !== 'door') return { valid: false, error: 'Porta não encontrada' };
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.toggleDoor(params.doorId as string, simId);
    }
  },
  {
    name: 'close_door',
    description: 'Fechar uma porta',
    parameters: [
      { name: 'doorId', type: 'string', description: 'ID da porta', required: true }
    ],
    validate: (simId, params) => {
      const doorId = params.doorId as string;
      const door = worldState.getObject(doorId);
      if (!door || door.type !== 'door') return { valid: false, error: 'Porta não encontrada' };
      return { valid: true };
    },
    execute: (simId, params) => {
      return worldState.toggleDoor(params.doorId as string, simId);
    }
  }
];

export function getAllTools(): ToolHandler[] {
  return [...globalTools, ...roomTools];
}

export function getToolByName(name: string): ToolHandler | undefined {
  return getAllTools().find(t => t.name === name);
}
