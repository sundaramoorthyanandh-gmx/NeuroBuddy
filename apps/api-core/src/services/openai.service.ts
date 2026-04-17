import OpenAI from 'openai';
import { env } from '../config/env';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

interface GenerateResponseParams {
  systemPrompt: string;
  question: string;
  context: string;
  temperature: number;
  model?: string;
}

export const openaiService = {
  /** Standard completion (returns full string) */
  async generateResponse({
    systemPrompt,
    question,
    context,
    temperature,
    model = env.OPENAI_DEFAULT_MODEL,
  }: GenerateResponseParams): Promise<string> {
    const completion = await openai.chat.completions.create({
      model,
      temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Use the context below to answer the question accurately.\n\nContext:\n${context}\n\nQuestion: ${question}`,
        },
      ],
    });

    return completion.choices[0]?.message?.content ?? 'No response generated.';
  },

  /** Streaming response — yields tokens for SSE endpoints (future use) */
  async *generateResponseStream(
    params: GenerateResponseParams
  ): AsyncGenerator<string> {
    const stream = await openai.chat.completions.create({
      model: params.model ?? env.OPENAI_DEFAULT_MODEL,
      temperature: params.temperature,
      stream: true,
      messages: [
        { role: 'system', content: params.systemPrompt },
        {
          role: 'user',
          content: `Context:\n${params.context}\n\nQuestion: ${params.question}`,
        },
      ],
    });

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content;
      if (token) yield token;
    }
  },
};
