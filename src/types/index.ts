// Tipos base para o simulador de agentes autônomos

export interface Vector2D {
  x: number;
  y: number;
}

export interface Position extends Vector2D {}

export type ObjectType =
  | 'furniture'
  | 'appliance'
  | 'door'
  | 'window'
  | 'decoration'
  | 'storage'
  | 'electronic';

export interface GameObject {
  id: string;
  name: string;
  type: ObjectType;
  description: string;
  position: Position;
  properties: Record<string, unknown>;
}

export interface Door extends GameObject {
  type: 'door';
  connectsTo: string; // roomId
  isLocked: boolean;
  isOpen: boolean;
}

export interface Container extends GameObject {
  type: 'storage';
  isOpen: boolean;
  items: string[]; // item ids
}

export interface Room {
  id: string;
  name: string;
  description: string;
  position: Position;
  size: Vector2D;
  objects: GameObject[];
  exits: string[]; // room IDs connected via doors
}

export type NeedType = 'hunger' | 'energy' | 'hygiene' | 'bladder' | 'social' | 'fun' | 'room';

export interface Need {
  type: NeedType;
  value: number; // 0-100
  decayRate: number; // points per turn
}

export interface PersonalityTrait {
  trait: string;
  value: number; // -100 to 100
}

export type Mood = 'happy' | 'neutral' | 'sad' | 'angry' | 'excited' | 'bored' | 'tired';

export interface Sim {
  id: string;
  name: string;
  age: number;
  personality: PersonalityTrait[];
  currentRoomId: string;
  position: Position;
  needs: Need[];
  mood: Mood;
  inventory: string[];
  relationships: Map<string, number>; // simId -> affinity (-100 to 100)
  memoryBuffer: string[]; // recent memories (last N turns)
}

export type ToolParameterType = 'string' | 'number' | 'boolean' | 'object' | 'array';

export interface ToolParameter {
  name: string;
  type: ToolParameterType;
  description: string;
  required: boolean;
  enum?: string[];
}

export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameter[];
  scope: 'global' | 'room' | 'object';
  validContexts?: string[]; // room types where this tool is available
}

export interface ActionResult {
  success: boolean;
  message?: string;
  stateChanges?: Record<string, unknown>;
  error?: string;
}

export interface ToolExecution {
  toolName: string;
  parameters: Record<string, unknown>;
  result: ActionResult;
  timestamp: number;
}

export interface TurnResult {
  simId: string;
  turnNumber: number;
  perception: string;
  decision: ToolExecution;
  actionResult: ActionResult;
  memoryUpdate: string;
}

export interface GameConfig {
  maxMemoryBuffer: number;
  embeddingModel: string;
  llmModel: string;
  llmBaseUrl: string;
  chromaUrl?: string;
}
