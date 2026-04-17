import OpenAI from 'openai';
import axios from 'axios';
import { env } from '../config/env';
import { EmbeddingProvider } from '@neurobuddy/shared-types';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const embeddingService = {
  /** Embed a single string using the specified model */
  async embed(text: string, model: string, provider: EmbeddingProvider): Promise<number[]> {
    if (provider === 'openai') {
      const response = await openai.embeddings.create({ model, input: text });
      return response.data[0].embedding;
    }

    if (provider === 'voyageai') {
      const response = await axios.post(
        'https://api.voyageai.com/v1/embeddings',
        { model, input: [text] },
        { headers: { Authorization: `Bearer ${env.VOYAGE_API_KEY}` } }
      );
      return response.data.data[0].embedding as number[];
    }

    throw new Error(`Unknown embedding provider: ${provider}`);
  },

  /** Batch-embed an array of strings (more efficient — one API call) */
  async embedBatch(
    texts: string[],
    model: string,
    provider: EmbeddingProvider
  ): Promise<number[][]> {
    if (provider === 'openai') {
      // OpenAI supports up to 2048 inputs per call
      const BATCH_SIZE = 100;
      const results: number[][] = [];

      for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        const batch = texts.slice(i, i + BATCH_SIZE);
        const response = await openai.embeddings.create({ model, input: batch });
        results.push(...response.data.map(d => d.embedding));
      }

      return results;
    }

    if (provider === 'voyageai') {
      const response = await axios.post(
        'https://api.voyageai.com/v1/embeddings',
        { model, input: texts },
        { headers: { Authorization: `Bearer ${env.VOYAGE_API_KEY}` } }
      );
      return (response.data.data as Array<{ embedding: number[] }>).map(d => d.embedding);
    }

    throw new Error(`Unknown embedding provider: ${provider}`);
  },
};
