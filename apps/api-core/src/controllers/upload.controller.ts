import { Request, Response, NextFunction } from 'express';
import { ingestionQueue } from '../workers/ingestion.worker';
import { query } from '../models/db';
import { AppError } from '../middleware/error.middleware';
import { v4 as uuidv4 } from 'uuid';
import { SUPPORTED_MIME_TYPES } from '@neurobuddy/shared-types';

export const uploadController = {
  async uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = req.file;
      const clerkUserId = req.auth!.userId;

      if (!file) throw new AppError(400, 'No file provided');

      const fileType = SUPPORTED_MIME_TYPES[file.mimetype];
      if (!fileType) throw new AppError(400, `Unsupported file type: ${file.mimetype}`);

      // Resolve internal user profile
      const [userProfile] = await query<{ id: string; profession: string }>(
        'SELECT id, profession FROM user_profiles WHERE clerk_user_id = $1',
        [clerkUserId]
      );
      if (!userProfile) {
        throw new AppError(404, 'User profile not found. Please complete onboarding first.');
      }

      // Create document record (pending)
      const documentId = uuidv4();
      await query(
        `INSERT INTO documents (id, user_id, original_filename, file_type, file_size, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')`,
        [documentId, userProfile.id, file.originalname, fileType, file.size]
      );

      // Enqueue ingestion job (file buffer as base64 passed to worker)
      const job = await ingestionQueue.add('ingest', {
        documentId,
        userId: userProfile.id,
        clerkUserId,
        profession: userProfile.profession,
        fileBuffer: file.buffer.toString('base64'),
        fileName: file.originalname,
        mimeType: file.mimetype,
        fileType,
      });

      // Mirror job in Postgres for status polling
      await query(
        `INSERT INTO ingestion_jobs (document_id, bullmq_job_id, status)
         VALUES ($1, $2, 'queued')`,
        [documentId, job.id]
      );

      res.status(202).json({
        message: 'File queued for ingestion',
        documentId,
        jobId: job.id,
        status: 'pending',
      });
    } catch (error) {
      next(error);
    }
  },

  async listDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const documents = await query(
        `SELECT d.*
         FROM documents d
         JOIN user_profiles u ON d.user_id = u.id
         WHERE u.clerk_user_id = $1
         ORDER BY d.created_at DESC`,
        [req.auth!.userId]
      );
      res.json({ documents });
    } catch (error) {
      next(error);
    }
  },

  async getDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [doc] = await query(
        `SELECT d.*
         FROM documents d
         JOIN user_profiles u ON d.user_id = u.id
         WHERE d.id = $1 AND u.clerk_user_id = $2`,
        [req.params.documentId, req.auth!.userId]
      );
      if (!doc) throw new AppError(404, 'Document not found');
      res.json({ document: doc });
    } catch (error) {
      next(error);
    }
  },

  async deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // TODO: Also delete from Qdrant via qdrantService.deleteByDocumentId
      await query(
        `DELETE FROM documents d
         USING user_profiles u
         WHERE d.id = $1 AND d.user_id = u.id AND u.clerk_user_id = $2`,
        [req.params.documentId, req.auth!.userId]
      );
      res.json({ message: 'Document deleted' });
    } catch (error) {
      next(error);
    }
  },
};
