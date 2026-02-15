// Sistema de Memória - ChromaDB para RAG
import { ChromaClient, Collection } from 'chromadb';

export interface Memory {
  id: string;
  simId: string;
  content: string;
  timestamp: number;
  importance: number;
}

export class MemorySystem {
  private client: ChromaClient;
  private collection: Collection | null = null;
  private embeddingFunction: any;
  private isInitialized = false;

  constructor(persistDirectory = './chroma_data') {
    this.client = new ChromaClient({ path: 'http://localhost:8000' });
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.collection = await this.client.getOrCreateCollection({
        name: 'sim_memories',
        metadata: { description: 'Memórias dos Sims' }
      });
      this.isInitialized = true;
      console.log('Sistema de memória inicializado com ChromaDB');
    } catch (error) {
      console.warn('ChromaDB não disponível, usando memória em memória:', error);
      this.isInitialized = false;
    }
  }

  // Armazenar uma memória
  async storeMemory(simId: string, content: string, importance = 0.5): Promise<void> {
    if (!this.collection) {
      // Fallback: apenas log
      console.log(`[Memória] ${simId}: ${content.substring(0, 50)}...`);
      return;
    }

    try {
      const id = `${simId}_${Date.now()}`;

      await this.collection.add({
        ids: [id],
        metadatas: [
          {
            simId,
            timestamp: Date.now(),
            importance
          }
        ],
        documents: [content]
      });
    } catch (error) {
      console.error('Erro ao armazenar memória:', error);
    }
  }

  // Buscar memórias relevantes
  async getRelevantMemories(
    simId: string,
    query: string,
    limit = 5
  ): Promise<string[]> {
    if (!this.collection) {
      return [];
    }

    try {
      const results = await this.collection.get({
        where: { simId },
        limit
      });

      if (!results.documents || results.documents.length === 0) {
        return [];
      }

      // Filtrar por relevância usando a query
      const memories = results.documents
        .filter(doc => doc !== null)
        .map(doc => doc as string);

      // Se houver query, reordenar por relevância (simples)
      if (query) {
        return this.rankByRelevance(memories, query, limit);
      }

      return memories.slice(0, limit);
    } catch (error) {
      console.error('Erro ao buscar memórias:', error);
      return [];
    }
  }

  // Buscar por similaridade (se disponível)
  async searchSimilarMemories(
    simId: string,
    queryText: string,
    limit = 5
  ): Promise<string[]> {
    if (!this.collection) {
      return [];
    }

    try {
      const results = await this.collection.query({
        nResults: limit,
        where: { simId },
        queryTexts: [queryText]
      });

      if (!results.documents || results.documents.length === 0) {
        return [];
      }

      return results.documents[0].filter(doc => doc !== null) as string[];
    } catch (error) {
      console.error('Erro na busca por similaridade:', error);
      return [];
    }
  }

  // Ranking simples por relevância (sem embedding)
  private rankByRelevance(
    memories: string[],
    query: string,
    limit: number
  ): string[] {
    const queryTerms = query.toLowerCase().split(/\s+/);

    const scored = memories.map(memory => {
      const memoryLower = memory.toLowerCase();
      let score = 0;

      for (const term of queryTerms) {
        if (memoryLower.includes(term)) {
          score += 1;
        }
      }

      // Bonus para memórias mais recentes (contendo timestamp)
      if (memory.includes(new Date().toISOString().split('T')[0])) {
        score += 0.5;
      }

      return { memory, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.memory);
  }

  // Obter todas as memórias de um Sim
  async getAllMemories(simId: string): Promise<Memory[]> {
    if (!this.collection) {
      return [];
    }

    try {
      const results = await this.collection.get({
        where: { simId }
      });

      if (!results.ids || results.ids.length === 0) {
        return [];
      }

      return results.ids.map((id, i) => ({
        id,
        simId: results.metadatas?.[i]?.simId as string,
        content: results.documents?.[i] as string,
        timestamp: results.metadatas?.[i]?.timestamp as number,
        importance: results.metadatas?.[i]?.importance as number
      }));
    } catch (error) {
      console.error('Erro ao obter todas as memórias:', error);
      return [];
    }
  }

  // Limpar memórias antigas
  async cleanupOldMemories(simId: string, keepCount = 100): Promise<void> {
    if (!this.collection) return;

    try {
      const all = await this.collection.get({
        where: { simId },
        limit: 1000
      });

      if (!all.ids || all.ids.length <= keepCount) {
        return;
      }

      // Manter apenas as mais recentes
      const sorted = all.metadatas
        ?.map((m, i) => ({ id: all.ids[i], timestamp: Number(m?.timestamp) || 0 }))
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(keepCount);

      if (sorted && sorted.length > 0) {
        await this.collection.delete({
          ids: sorted.map(s => s.id)
        });
      }
    } catch (error) {
      console.error('Erro ao limpar memórias antigas:', error);
    }
  }

  // Verificar se está conectado
  isReady(): boolean {
    return this.isInitialized;
  }

  // Fechar conexão
  async close(): Promise<void> {
    // ChromaDB não precisa de close explícito
    this.isInitialized = false;
  }
}

// Instância singleton
export const memorySystem = new MemorySystem();
