export type EmbeddingProvider = 'openai' | 'voyageai';

export interface EmbeddingModelConfig {
  provider: EmbeddingProvider;
  model: string;
  dimensions: number;
  /** Max input tokens (for chunk size guidance) */
  maxTokens: number;
  /** USD cost per 1K tokens (for reference/display) */
  costPer1kTokens: number;
}

/** All supported embedding models with their specs */
export const EMBEDDING_MODELS: Record<string, EmbeddingModelConfig> = {
  'text-embedding-3-small': {
    provider: 'openai',
    model: 'text-embedding-3-small',
    dimensions: 1536,
    maxTokens: 8191,
    costPer1kTokens: 0.00002,
  },
  'text-embedding-3-large': {
    provider: 'openai',
    model: 'text-embedding-3-large',
    dimensions: 3072,
    maxTokens: 8191,
    costPer1kTokens: 0.00013,
  },
  'voyage-law-2': {
    provider: 'voyageai',
    model: 'voyage-law-2',
    dimensions: 1024,
    maxTokens: 16000,
    costPer1kTokens: 0.00012,
  },
};
