import { Request, Response, NextFunction } from 'express';
import { query } from '../models/db';
import { AppError } from '../middleware/error.middleware';
import { PROFESSION_PRESETS } from '@neurobuddy/shared-types';
import { v4 as uuidv4 } from 'uuid';

export const userController = {
  /** Get user profile — auto-creates on first login (Clerk webhook alternative) */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const clerkUserId = req.auth!.userId;

      let [profile] = await query(
        'SELECT * FROM user_profiles WHERE clerk_user_id = $1',
        [clerkUserId]
      );

      if (!profile) {
        // First login — create profile with student defaults
        const id = uuidv4();
        [profile] = await query(
          `INSERT INTO user_profiles (id, clerk_user_id, profession)
           VALUES ($1, $2, 'student') RETURNING *`,
          [id, clerkUserId]
        );
      }

      const preset = PROFESSION_PRESETS[profile.profession as keyof typeof PROFESSION_PRESETS]
        ?? PROFESSION_PRESETS.student;

      res.json({ profile, preset });
    } catch (error) {
      next(error);
    }
  },

  /** Update full profile including pro-user custom config */
  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const clerkUserId = req.auth!.userId;
      const { profession, customConfig } = req.body as {
        profession?: string;
        customConfig?: {
          embeddingModel?: string;
          temperature?: number;
          topK?: number;
          chunkSize?: number;
          chunkOverlap?: number;
          systemPrompt?: string;
        };
      };

      if (profession && !PROFESSION_PRESETS[profession as keyof typeof PROFESSION_PRESETS]) {
        throw new AppError(400, `Invalid profession key: "${profession}"`);
      }

      const setClauses: string[] = ['updated_at = NOW()'];
      const values: unknown[] = [];
      let i = 1;

      if (profession) { setClauses.push(`profession = $${i++}`); values.push(profession); }
      if (customConfig?.embeddingModel) { setClauses.push(`custom_embedding_model = $${i++}`); values.push(customConfig.embeddingModel); }
      if (customConfig?.temperature !== undefined) { setClauses.push(`custom_temperature = $${i++}`); values.push(customConfig.temperature); }
      if (customConfig?.topK !== undefined) { setClauses.push(`custom_top_k = $${i++}`); values.push(customConfig.topK); }
      if (customConfig?.chunkSize !== undefined) { setClauses.push(`custom_chunk_size = $${i++}`); values.push(customConfig.chunkSize); }
      if (customConfig?.chunkOverlap !== undefined) { setClauses.push(`custom_chunk_overlap = $${i++}`); values.push(customConfig.chunkOverlap); }
      if (customConfig?.systemPrompt !== undefined) { setClauses.push(`custom_system_prompt = $${i++}`); values.push(customConfig.systemPrompt); }

      values.push(clerkUserId);

      const [updated] = await query(
        `UPDATE user_profiles SET ${setClauses.join(', ')}
         WHERE clerk_user_id = $${i} RETURNING *`,
        values
      );

      res.json({
        profile: updated,
        preset: PROFESSION_PRESETS[updated.profession as keyof typeof PROFESSION_PRESETS],
      });
    } catch (error) {
      next(error);
    }
  },

  /** Quick profession switch — separate endpoint for the flyout selector */
  async updateProfession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { profession } = req.body as { profession: string };
      if (!PROFESSION_PRESETS[profession as keyof typeof PROFESSION_PRESETS]) {
        throw new AppError(400, `Invalid profession: "${profession}"`);
      }

      const [updated] = await query(
        `UPDATE user_profiles SET profession = $1, updated_at = NOW()
         WHERE clerk_user_id = $2 RETURNING *`,
        [profession, req.auth!.userId]
      );

      res.json({
        profession,
        preset: PROFESSION_PRESETS[profession as keyof typeof PROFESSION_PRESETS],
        message: 'Profession updated. New documents will use updated embedding config.',
      });
    } catch (error) {
      next(error);
    }
  },

  async getReminders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reminders = await query(
        `SELECT r.*
         FROM reminders r
         JOIN user_profiles u ON r.user_id = u.id
         WHERE u.clerk_user_id = $1
           AND r.is_dismissed = FALSE
         ORDER BY r.due_date ASC NULLS LAST`,
        [req.auth!.userId]
      );
      res.json({ reminders });
    } catch (error) {
      next(error);
    }
  },

  async dismissReminder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await query(
        `UPDATE reminders r
         SET is_dismissed = TRUE, updated_at = NOW()
         FROM user_profiles u
         WHERE r.id = $1 AND r.user_id = u.id AND u.clerk_user_id = $2`,
        [req.params.reminderId, req.auth!.userId]
      );
      res.json({ message: 'Reminder dismissed' });
    } catch (error) {
      next(error);
    }
  },
};
