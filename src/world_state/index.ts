// Motor de jogo - Gerenciamento de estado do mundo
import { Room, GameObject, Door, Sim, ActionResult, Position, Need, NeedType } from '../types/index.js';

export class WorldState {
  private rooms: Map<string, Room> = new Map();
  private sims: Map<string, Sim> = new Map();
  private objects: Map<string, GameObject> = new Map();

  constructor() {
    this.initializeDefaultWorld();
  }

  private initializeDefaultWorld(): void {
    // Criar cômodos padrão
    const bedroom = this.createRoom('bedroom', 'Quarto', 'Um quarto confortável com uma cama e guarda-roupa', { x: 0, y: 0 }, { x: 5, y: 5 });
    const kitchen = this.createRoom('kitchen', 'Cozinha', 'Uma cozinha com eletrodomésticos e bancadas', { x: 5, y: 0 }, { x: 6, y: 4 });
    const livingRoom = this.createRoom('living_room', 'Sala de Estar', 'Uma sala ampla com sofá e TV', { x: 0, y: 5 }, { x: 8, y: 5 });
    const bathroom = this.createRoom('bathroom', 'Banheiro', 'Um banheiro com chuveiro e pia', { x: 11, y: 0 }, { x: 3, y: 3 });

    // Conectar cômodos com portas
    this.connectRooms('bedroom', 'living_room');
    this.connectRooms('kitchen', 'living_room');
    this.connectRooms('bathroom', 'bedroom');
    this.connectRooms('bathroom', 'living_room');
    this.connectRooms('bathroom', 'living_room');

    // Adicionar objetos aos cômodos
    this.addObjectToRoom('bedroom', {
      id: 'bed_1',
      name: 'Cama',
      type: 'furniture',
      description: 'Uma cama de casal macia',
      position: { x: 2, y: 2 },
      properties: { canSleep: true }
    });

    this.addObjectToRoom('bedroom', {
      id: 'wardrobe_1',
      name: 'Guarda-roupa',
      type: 'storage',
      description: 'Um guarda-roupa grande',
      position: { x: 4, y: 1 },
      properties: { isOpen: false, capacity: 20 }
    });

    this.addObjectToRoom('kitchen', {
      id: 'fridge_1',
      name: 'Geladeira',
      type: 'appliance',
      description: 'Uma geladeira cheia',
      position: { x: 1, y: 1 },
      properties: { contains: ['food_1', 'food_2'] }
    });

    this.addObjectToRoom('kitchen', {
      id: 'stove_1',
      name: 'Fogão',
      type: 'appliance',
      description: 'Um fogão de 4 bocas',
      position: { x: 3, y: 1 },
      properties: { canCook: true }
    });

    this.addObjectToRoom('living_room', {
      id: 'sofa_1',
      name: 'Sofá',
      type: 'furniture',
      description: 'Um sofá confortável',
      position: { x: 3, y: 2 },
      properties: { canSit: true }
    });

    this.addObjectToRoom('living_room', {
      id: 'tv_1',
      name: 'TV',
      type: 'electronic',
      description: 'Uma TV de 50 polegadas',
      position: { x: 6, y: 1 },
      properties: { isOn: false, channel: 1 }
    });

    this.addObjectToRoom('bathroom', {
      id: 'shower_1',
      name: 'Chuveiro',
      type: 'appliance',
      description: 'Um chuveiro quente',
      position: { x: 1, y: 1 },
      properties: { waterTemperature: 40 }
    });

    this.addObjectToRoom('bathroom', {
      id: 'toilet_1',
      name: 'Vaso Sanitário',
      type: 'appliance',
      description: 'Um vaso sanitário limpo',
      position: { x: 2, y: 2 },
      properties: { isFlushed: true }
    });
  }

  private createRoom(id: string, name: string, description: string, position: Position, size: { x: number; y: number }): Room {
    const room: Room = {
      id,
      name,
      description,
      position,
      size,
      objects: [],
      exits: []
    };
    this.rooms.set(id, room);
    return room;
  }

  private connectRooms(roomId1: string, roomId2: string): void {
    const room1 = this.rooms.get(roomId1);
    const room2 = this.rooms.get(roomId2);

    if (!room1 || !room2) {
      throw new Error('Room not found');
    }

    // Adicionar porta
    const doorId = `door_${roomId1}_${roomId2}`;
    const door: Door = {
      id: doorId,
      name: `Porta para ${room2.name}`,
      type: 'door',
      description: `Uma porta conectando ${room1.name} a ${room2.name}`,
      position: { x: 0, y: 0 }, // Position will be calculated based on room layout
      properties: {},
      connectsTo: roomId2,
      isLocked: false,
      isOpen: true
    };

    this.objects.set(doorId, door);
    room1.objects.push(door);
    room1.exits.push(roomId2);
    room2.exits.push(roomId1);
  }

  private addObjectToRoom(roomId: string, object: GameObject): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`Room ${roomId} not found`);
    }
    room.objects.push(object);
    this.objects.set(object.id, object);
  }

  // ========== Getters ==========

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  getSim(simId: string): Sim | undefined {
    return this.sims.get(simId);
  }

  getAllSims(): Sim[] {
    return Array.from(this.sims.values());
  }

  getObject(objectId: string): GameObject | undefined {
    return this.objects.get(objectId);
  }

  getObjectsInRoom(roomId: string): GameObject[] {
    const room = this.rooms.get(roomId);
    return room ? room.objects : [];
  }

  getSimsInRoom(roomId: string): Sim[] {
    return Array.from(this.sims.values()).filter(sim => sim.currentRoomId === roomId);
  }

  // ========== Sim Management ==========

  addSim(sim: Sim): void {
    // Inicializar necessidades padrão se não existirem
    if (sim.needs.length === 0) {
      sim.needs = this.createDefaultNeeds();
    }
    this.sims.set(sim.id, sim);
  }

  private createDefaultNeeds(): Need[] {
    return [
      { type: 'hunger', value: 80, decayRate: 5 },
      { type: 'energy', value: 90, decayRate: 3 },
      { type: 'hygiene', value: 70, decayRate: 4 },
      { type: 'bladder', value: 85, decayRate: 6 },
      { type: 'social', value: 60, decayRate: 2 },
      { type: 'fun', value: 50, decayRate: 4 },
      { type: 'room', value: 75, decayRate: 1 }
    ];
  }

  // ========== Tools do Motor de Jogo ==========

  // Mover Sim para outro cômodo
  moveSimToRoom(simId: string, targetRoomId: string): ActionResult {
    const sim = this.sims.get(simId);
    if (!sim) {
      return { success: false, error: 'Sim não encontrado' };
    }

    const targetRoom = this.rooms.get(targetRoomId);
    if (!targetRoom) {
      return { success: false, error: `Cômodo ${targetRoomId} não encontrado` };
    }

    // Verificar se há uma porta conectando os cômodos
    const currentRoom = this.rooms.get(sim.currentRoomId);
    if (!currentRoom) {
      return { success: false, error: 'Cômodo atual não encontrado' };
    }

    if (!currentRoom.exits.includes(targetRoomId)) {
      return { success: false, error: `Não há saída do ${currentRoom.name} para ${targetRoom.name}` };
    }

    // Verificar se a porta está trancada
    const door = currentRoom.objects.find(obj =>
      obj.type === 'door' && (obj as Door).connectsTo === targetRoomId
    );

    if (door && (door as Door).isLocked) {
      return { success: false, error: 'A porta está trancada' };
    }

    // Mover o Sim
    sim.currentRoomId = targetRoomId;
    sim.position = { x: targetRoom.position.x + 1, y: targetRoom.position.y + 1 };

    return {
      success: true,
      message: `${sim.name} foi para ${targetRoom.name}`,
      stateChanges: { currentRoomId: targetRoomId }
    };
  }

  // Abrir/Fechar porta
  toggleDoor(doorId: string, simId: string): ActionResult {
    const door = this.objects.get(doorId) as Door | undefined;
    if (!door || door.type !== 'door') {
      return { success: false, error: 'Porta não encontrada' };
    }

    door.isOpen = !door.isOpen;
    return {
      success: true,
      message: door.isOpen ? 'Porta aberta' : 'Porta fechada',
      stateChanges: { isOpen: door.isOpen }
    };
  }

  // Bloquear/Desbloquear porta
  toggleDoorLock(doorId: string, simId: string): ActionResult {
    const door = this.objects.get(doorId) as Door | undefined;
    if (!door || door.type !== 'door') {
      return { success: false, error: 'Porta não encontrada' };
    }

    door.isLocked = !door.isLocked;
    return {
      success: true,
      message: door.isLocked ? 'Porta trancada' : 'Porta destrancada',
      stateChanges: { isLocked: door.isLocked }
    };
  }

  // Usar objeto (genérico)
  useObject(simId: string, objectId: string): ActionResult {
    const sim = this.sims.get(simId);
    if (!sim) {
      return { success: false, error: 'Sim não encontrado' };
    }

    const room = this.rooms.get(sim.currentRoomId);
    if (!room) {
      return { success: false, error: 'Cômodo não encontrado' };
    }

    const object = room.objects.find(obj => obj.id === objectId);
    if (!object) {
      return { success: false, error: `Objeto ${objectId} não encontrado neste cômodo` };
    }

    // Lógica específica por tipo de objeto
    switch (object.type) {
      case 'furniture':
        if (object.properties.canSleep) {
          return this.sleep(sim);
        }
        if (object.properties.canSit) {
          return { success: true, message: `${sim.name} sentou no ${object.name}` };
        }
        return { success: true, message: `${sim.name} interagiu com ${object.name}` };

      case 'appliance':
        if (object.id.includes('fridge')) {
          return this.eat(sim);
        }
        if (object.id.includes('shower')) {
          return this.shower(sim);
        }
        if (object.id.includes('toilet')) {
          return this.useToilet(sim);
        }
        return { success: true, message: `${sim.name} usou ${object.name}` };

      case 'electronic':
        if (object.id.includes('tv')) {
          const isOn = !(object.properties.isOn as boolean);
          object.properties.isOn = isOn;
          return {
            success: true,
            message: isOn ? `${sim.name} ligou a TV` : `${sim.name} desligou a TV`,
            stateChanges: { isOn }
          };
        }
        return { success: true, message: `${sim.name} interagiu com ${object.name}` };

      default:
        return { success: true, message: `${sim.name} interagiu com ${object.name}` };
    }
  }

  // Ações do Sim
  private sleep(sim: Sim): ActionResult {
    const energyNeed = sim.needs.find(n => n.type === 'energy');
    if (energyNeed) {
      energyNeed.value = Math.min(100, energyNeed.value + 50);
    }
    return { success: true, message: `${sim.name} dormiu e recuperou energia` };
  }

  private eat(sim: Sim): ActionResult {
    const hungerNeed = sim.needs.find(n => n.type === 'hunger');
    if (hungerNeed) {
      hungerNeed.value = Math.min(100, hungerNeed.value + 30);
    }
    return { success: true, message: `${sim.name} comeu e não está mais com fome` };
  }

  private shower(sim: Sim): ActionResult {
    const hygieneNeed = sim.needs.find(n => n.type === 'hygiene');
    if (hygieneNeed) {
      hygieneNeed.value = Math.min(100, hygieneNeed.value + 40);
    }
    return { success: true, message: `${sim.name} tomou banho e está limpo` };
  }

  private useToilet(sim: Sim): ActionResult {
    const bladderNeed = sim.needs.find(n => n.type === 'bladder');
    if (bladderNeed) {
      bladderNeed.value = Math.min(100, bladderNeed.value + 40);
    }
    return { success: true, message: `${sim.name} usou o banheiro` };
  }

  // Decay de necessidades a cada turno
  decayNeeds(simId: string): void {
    const sim = this.sims.get(simId);
    if (!sim) return;

    for (const need of sim.needs) {
      need.value = Math.max(0, need.value - need.decayRate);
    }
    this.updateMood(sim);
  }

  private updateMood(sim: Sim): void {
    const avgNeed = sim.needs.reduce((sum, n) => sum + n.value, 0) / sim.needs.length;

    if (avgNeed < 20) {
      sim.mood = 'sad';
    } else if (avgNeed < 40) {
      sim.mood = 'bored';
    } else if (avgNeed < 60) {
      sim.mood = 'neutral';
    } else if (avgNeed < 80) {
      sim.mood = 'happy';
    } else {
      sim.mood = 'excited';
    }

    // Verificar necessidades críticas
    const critical = sim.needs.find(n => n.value < 10);
    if (critical) {
      sim.mood = critical.type === 'hunger' ? 'sad' : 'tired';
    }
  }

  // Gerar percepção do Sim
  getPerception(simId: string): string {
    const sim = this.sims.get(simId);
    if (!sim) return '';

    const room = this.rooms.get(sim.currentRoomId);
    if (!room) return '';

    const otherSims = this.getSimsInRoom(simId).filter(s => s.id !== simId);
    const objects = room.objects.filter(o => o.type !== 'door');

    let perception = `Você está em ${room.name}. ${room.description}\n`;

    if (otherSims.length > 0) {
      perception += `\nPessoas presentes: ${otherSims.map(s => s.name).join(', ')}\n`;
    }

    if (objects.length > 0) {
      const objectList = objects.map(o => o.name).join(', ');
      perception += `\nObjetos: ${objectList}\n`;
    }

    // Status das necessidades
    const critical = sim.needs.filter(n => n.value < 40);
    if (critical.length > 0) {
      perception += `\nNecessidades baixas: ${critical.map(n => `${n.type} (${n.value})`).join(', ')}\n`;
    }

    return perception;
  }

  // Obtertool disponíveis para o cômodo atual
  getAvailableTools(simId: string): string[] {
    const sim = this.sims.get(simId);
    if (!sim) return [];

    const room = this.rooms.get(sim.currentRoomId);
    if (!room) return [];

    const tools: string[] = ['move', 'think', 'look_around', 'inventory'];

    // Adicionar ferramentas baseadas nos objetos do cômodo
    for (const obj of room.objects) {
      if (obj.type === 'furniture' && obj.properties.canSleep) {
        tools.push('sleep');
      }
      if (obj.type === 'appliance') {
        if (obj.id.includes('fridge')) tools.push('eat');
        if (obj.id.includes('shower')) tools.push('shower');
        if (obj.id.includes('toilet')) tools.push('use_toilet');
        if (obj.id.includes('stove')) tools.push('cook');
      }
      if (obj.type === 'electronic' && obj.id.includes('tv')) {
        tools.push('watch_tv');
      }
    }

    // Adicionar ferramentas de movimento para portas
    if (room.exits.length > 0) {
      tools.push('open_door', 'close_door');
    }

    return tools;
  }
}

export const worldState = new WorldState();
