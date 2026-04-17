import { QdrantClient } from '@qdrant/js-client-rest';
import { env } from '../config/env';
import { QDRANT_COLLECTIONS, getQdrantCollection } from '@neurobuddy/shared-types';

const client = new QdrantClient({
  url: env.QDRANT_URL,
  apiKey: env.QDRANT_API_KEY || undefined,
});

export const qdrantService = {
  /** Called at server startup — ensures all model collections exist */
  async initializeCollections(): Promise<void> {
    for (const [collectionName, dimensions] of Object.entries(QDRANT_COLLECTIONS)) {
      try {
        await client.getCollection(collectionName);
        console.log(`    ↪ Collection "${collectionName}" already exists`);
      } catch {
        await client.createCollection(collectionName, {
          vectors: { size: dimensions, distance: 'Cosine' },
          optimizers_config: { default_segment_number: 2 },
        });

        // Payload indexes for fast multi-tenant filtering
        await client.createPayloadIndex(collectionName, {
          field_name: 'userId',
          field_schema: 'keyword',
        });
        await client.createPayloadIndex(collectionName, {
          field_name: 'documentId',
          field_schema: 'keyword',
        });

        console.log(`    ↪ Created "${collectionName}" (${dimensions}d)`);
      }
    }
  },

  /** Upsert embedded chunks into the appropriate collection */
  async upsertChunks(params: {
    embeddingModel: string;
    chunks: Array<{
      id: string;
      vector: number[];
      payload: Record<string, unknown>;
    }>;
  }): Promise<void> {
    const collectionName = getQdrantCollection(params.embeddingModel);
    await client.upsert(collectionName, {
      wait: true,
      points: params.chunks,
    });
  },

  /** Semantic search filtered by userId (and optionally specific documentIds) */
  async search(params: {
    embedding: number[];
    embeddingModel: string;
    userId: string;
    topK: number;
    documentIds?: string[];
  }) {
    const collectionName = getQdrantCollection(params.embeddingModel);

    const filter: Record<string, unknown> = {
      must: [{ key: 'userId', match: { value: params.userId } }],
    };

    if (params.documentIds?.length) {
      (filter.must as unknown[]).push({
        key: 'documentId',
        match: { any: params.documentIds },
      });
    }

    return client.search(collectionName, {
      vector: params.embedding,
      limit: params.topK,
      filter,
      with_payload: true,
    });
  },

  /** Remove all points belonging to a deleted document */
  async deleteByDocumentId(embeddingModel: string, documentId: string): Promise<void> {
    const collectionName = getQdrantCollection(embeddingModel);
    await client.delete(collectionName, {
      filter: {
        must: [{ key: 'documentId', match: { value: documentId } }],
      },
    });
  },
};

export async function initializeQdrantCollections(): Promise<void> {
  return qdrantService.initializeCollections();
}
