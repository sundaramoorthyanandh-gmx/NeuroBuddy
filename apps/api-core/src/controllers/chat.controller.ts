import { Request, Response, NextFunction } from 'express';
import { query } from '../models/db';
import { AppError } from '../middleware/error.middleware';
import { qdrantService } from '../services/qdrant.service';
import { embeddingService } from '../services/embedding.service';
import { openaiService } from '../services/openai.service';
import { PROFESSION_PRESETS } from '@neurobuddy/shared-types';

interface QueryBody {
  question: string;
  /** Optional: restrict search to specific document IDs */
  documentIds?: string[];
}

export const chatController = {
  async query(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { question, documentIds } = req.body as QueryBody;
      const clerkUserId = req.auth!.userId;

      if (!question?.trim()) throw new AppError(400, 'question is required');

      // Resolve user + their active profession preset
      const [userProfile] = await query<{
        id: string;
        profession: string;
        custom_embedding_model: string | null;
        custom_temperature: number | null;
        custom_top_k: number | null;
        custom_system_prompt: string | null;
      }>(
        'SELECT id, profession, custom_embedding_model, custom_temperature, custom_top_k, custom_system_prompt FROM user_profiles WHERE clerk_user_id = $1',
        [clerkUserId]
      );
      if (!userProfile) throw new AppError(404, 'User profile not found');

      const preset = PROFESSION_PRESETS[userProfile.profession as keyof typeof PROFESSION_PRESETS]
        ?? PROFESSION_PRESETS.student;

      // Allow custom overrides for pro users
      const embeddingModel = userProfile.custom_embedding_model || preset.embeddingModel;
      const temperature    = userProfile.custom_temperature    ?? preset.temperature;
      const topK           = userProfile.custom_top_k          ?? preset.topK;
      const systemPrompt   = userProfile.custom_system_prompt  || preset.systemPrompt;

      // Step 1: Embed query with user's model
      const queryVector = await embeddingService.embed(question, embeddingModel, preset.embeddingProvider);

      // Step 2: Retrieve relevant chunks from Qdrant
      const searchResults = await qdrantService.search({
        embedding: queryVector,
        embeddingModel,
        userId: userProfile.id,
        topK,
        documentIds,
      });

      if (searchResults.length === 0) {
        res.json({
          answer: "I couldn't find relevant information in your documents. Please upload relevant files first.",
          sources: [],
        });
        return;
      }

      // Step 3: Build context block
      const context = searchResults
        .map((r, i) => `[Source ${i + 1} — ${r.payload?.filename}]:\n${r.payload?.text}`)
        .join('\n\n---\n\n');

      // Step 4: Generate response
      const answer = await openaiService.generateResponse({
        systemPrompt,
        question,
        context,
        temperature,
      });

      res.json({
        answer,
        sources: searchResults.map(r => ({
          documentId:  r.payload?.documentId,
          filename:    r.payload?.filename,
          score:       r.score,
          chunkIndex:  r.payload?.chunkIndex,
        })),
      });
    } catch (error) {
      next(error);
    }
  },

  async getHistory(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // TODO: Implement chat history persistence in Postgres
      res.json({ history: [] });
    } catch (error) {
      next(error);
    }
  },
};
