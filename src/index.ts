// Ponto de entrada da aplicação
import { OllamaClient } from './llm_client/index.js';
import { MockLLMClient } from './llm_client/mock.js';
import { MemorySystem, memorySystem } from './memory_system/index.js';
import { AgentLogic } from './agent_logic/index.js';
import { worldState } from './world_state/index.js';

async function main() {
  console.log('=== Simulador de Agentes Autônomos ===\n');

  // Tentar usar Ollama, fallback para mock
  let llmClient: OllamaClient | MockLLMClient;
  const ollamaClient = new OllamaClient('minimax-m2.5:cloud');

  console.log('Verificando conexão com Ollama...');
  const isConnected = await ollamaClient.checkConnection();

  if (isConnected) {
    const models = await ollamaClient.listModels();
    if (models.length > 0) {
      console.log('✓ Ollama conectado. Modelos disponíveis:', models.join(', '));
      llmClient = ollamaClient;
    } else {
      console.log('⚠️  Nenhum modelo Ollama disponível. Usando simulação local.');
      llmClient = new MockLLMClient();
    }
  } else {
    console.log('⚠️  Ollama não disponível. Usando simulação local (sem LLM real).');
    console.log('   Para usar LLM real, inicie o Ollama: ollama serve');
    llmClient = new MockLLMClient();
  }

  // Inicializar sistema de memória
  await memorySystem.initialize();

  // Criar agente
  const agent = new AgentLogic(llmClient as any, memorySystem);

  // Criar um sim
  const sim = agent.createSim(
    'sim_1',
    'João',
    25,
    [
      { trait: 'extrovertido', value: 60 },
      { trait: 'preguiçoso', value: -20 },
      { trait: 'curioso', value: 40 }
    ],
    'bedroom'
  );

  console.log(`\n✓ Sim criado: ${sim.name}`);
  console.log(`  Localização inicial: ${worldState.getRoom(sim.currentRoomId)?.name}`);
  console.log(`  Necessidades: ${sim.needs.map(n => `${n.type}:${n.value}`).join(', ')}`);

  // Mostrar cômodos disponíveis
  console.log('\n--- Mapa da Casa ---');
  for (const room of worldState.getAllRooms()) {
    const objects = room.objects.filter(o => o.type !== 'door').map(o => o.name).join(', ');
    console.log(`  ${room.name}: ${objects || '(vazio)'}`);
  }

  // Executar alguns turnos de exemplo
  console.log('\n--- Iniciando Simulação ---\n');

  const maxTurns = 15;
  for (let turn = 1; turn <= maxTurns; turn++) {
    console.log(`\n=== Turno ${turn} ===`);

    try {
      const result = await agent.executeTurn('sim_1', turn);

      console.log(`Ação: ${result.decision.toolName}`);
      console.log(`Resultado: ${result.actionResult.message || result.actionResult.error}`);

      // Mostrar status após ação
      const simAfter = worldState.getSim('sim_1');
      if (simAfter) {
        const room = worldState.getRoom(simAfter.currentRoomId);
        console.log(`Local: ${room?.name}`);
        console.log(`Humor: ${simAfter.mood}`);
        console.log(`Fome: ${simAfter.needs.find(n => n.type === 'hunger')?.value}, Energia: ${simAfter.needs.find(n => n.type === 'energy')?.value}`);
      }
    } catch (error) {
      console.error(`Erro no turno ${turn}:`, error);
    }

    // Pequena pausa entre turnos
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log('\n--- Simulação Concluída ---');

  // Status final
  console.log(agent.getSimStatus('sim_1'));
}

main().catch(console.error);
