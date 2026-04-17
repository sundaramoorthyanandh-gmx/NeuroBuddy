import { Queue, Worker, Job } from 'bullmq';
import { env } from '../config/env';
import { pythonBridgeService } from '../services/python-bridge.service';
import { embeddingService } from '../services/embedding.service';
import { qdrantService } from '../services/qdrant.service';
import { reminderService } from '../services/reminder.service';
import { query } from '../models/db';
import { PROFESSION_PRESETS } from '@neurobuddy/shared-types';
import { v4 as uuidv4 } from 'uuid';

// ── Queue & Worker connection ──────────────────────────────────────────────────
const connection = { url: env.REDIS_URL };

export const ingestionQueue = new Queue('ingestion', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
    removeOnComplete: { age: 3600, count: 100 },
    removeOnFail: { count: 50 },
  },
});

// ── Job payload shape ──────────────────────────────────────────────────────────
export interface IngestionJobData {
  documentId: string;
  userId: string;
  clerkUserId: string;
  profession: string;
  /** File content as base64 (passed through Redis) */
  fileBuffer: string;
  fileName: string;
  mimeType: string;
  fileType: string;
}

// ── Worker ────────────────────────────────────────────────────────────────────
const _worker = new Worker<IngestionJobData>(
  'ingestion',
  async (job: Job<IngestionJobData>) => {
    const { documentId, userId, profession, fileBuffer, fileName, mimeType } = job.data;

    console.log(`\n🔄 Ingesting: "${fileName}" (${documentId})`);

    // Mark processing
    await query(
      `UPDATE documents SET status = 'processing', updated_at = NOW() WHERE id = $1`,
      [documentId]
    );
    await query(
      `UPDATE ingestion_jobs SET status = 'active', attempts = attempts + 1, updated_at = NOW()
       WHERE document_id = $1`,
      [documentId]
    );

    // ── Step 1: Python parser ────────────────────────────────────────────────
    await job.updateProgress(10);
    const isParserUp = await pythonBridgeService.healthCheck();
    if (!isParserUp) throw new Error('Python parser is unavailable');

    const buffer = Buffer.from(fileBuffer, 'base64');
    const parsed = await pythonBridgeService.parseFile({ fileBuffer: buffer, fileName, mimeType });
    console.log(`  ✅ Parsed — ${parsed.metadata.wordCount} words, ${parsed.metadata.extractedDates.length} dates`);

    // ── Step 2: Resolve profession preset ────────────────────────────────────
    await job.updateProgress(25);
    const preset =
      PROFESSION_PRESETS[profession as keyof typeof PROFESSION_PRESETS]
      ?? PROFESSION_PRESETS.student;

    // ── Step 3: Chunk the Markdown ───────────────────────────────────────────
    await job.updateProgress(35);
    const chunks = chunkText(parsed.markdownContent, preset.chunkSize, preset.chunkOverlap);
    console.log(`  ✅ Chunked — ${chunks.length} chunks (${preset.chunkSize} chars / ${preset.chunkOverlap} overlap)`);

    // ── Step 4: Batch embed ──────────────────────────────────────────────────
    await job.updateProgress(50);
    const embeddings = await embeddingService.embedBatch(
      chunks,
      preset.embeddingModel,
      preset.embeddingProvider
    );
    console.log(`  ✅ Embedded — model: ${preset.embeddingModel}`);

    // ── Step 5: Upsert to Qdrant ─────────────────────────────────────────────
    await job.updateProgress(70);
    const points = chunks.map((chunk, i) => ({
      id: uuidv4(),
      vector: embeddings[i],
      payload: {
        userId,
        documentId,
        filename: fileName,
        text: chunk,
        chunkIndex: i,
        profession,
        fileType: job.data.fileType,
      },
    }));

    await qdrantService.upsertChunks({ embeddingModel: preset.embeddingModel, chunks: points });
    console.log(`  ✅ Upserted ${points.length} points to Qdrant`);

    // ── Step 6: Create proactive reminders ───────────────────────────────────
    await job.updateProgress(85);
    if (parsed.metadata.extractedDates.length > 0) {
      const count = await reminderService.createRemindersFromDocument({
        userId,
        documentId,
        extractedDates: parsed.metadata.extractedDates,
      });
      console.log(`  ✅ Created ${count} reminder(s)`);
    }

    // ── Step 7: Mark complete ─────────────────────────────────────────────────
    const qdrantCollection = `nb_${preset.embeddingModel.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
    await query(
      `UPDATE documents
       SET status = 'completed', qdrant_collection = $1, metadata = $2, updated_at = NOW()
       WHERE id = $3`,
      [qdrantCollection, JSON.stringify(parsed.metadata), documentId]
    );
    await query(
      `UPDATE ingestion_jobs SET status = 'completed', updated_at = NOW() WHERE document_id = $1`,
      [documentId]
    );

    await job.updateProgress(100);
    console.log(`  ✅ Done — document ${documentId}\n`);
  },
  {
    connection,
    concurrency: 3,
  }
);

_worker.on('failed', async (job, err) => {
  console.error(`❌ Job ${job?.id} failed: ${err.message}`);
  if (job) {
    await query(
      `UPDATE documents SET status = 'failed', error_message = $1, updated_at = NOW() WHERE id = $2`,
      [err.message, job.data.documentId]
    );
    await query(
      `UPDATE ingestion_jobs SET status = 'failed', last_error = $1, updated_at = NOW()
       WHERE document_id = $2`,
      [err.message, job.data.documentId]
    );
  }
});

// ── Text chunker ───────────────────────────────────────────────────────────────
function chunkText(text: string, chunkSize: number, overlap: number): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const chunk = text.slice(start, end).trim();
    if (chunk.length > 20) chunks.push(chunk); // skip micro-fragments
    if (end === text.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}

export default ingestionQueue;
