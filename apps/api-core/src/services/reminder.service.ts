import cron from 'node-cron';
import { env } from '../config/env';
import { query } from '../models/db';
import { ExtractedDate } from '@neurobuddy/shared-types';

export const reminderService = {
  /**
   * Persist reminders extracted from a newly ingested document.
   * Called by the ingestion worker after parsing.
   */
  async createRemindersFromDocument(params: {
    userId: string;
    documentId: string;
    extractedDates: ExtractedDate[];
  }): Promise<number> {
    const { userId, documentId, extractedDates } = params;
    let created = 0;

    for (const dateEntity of extractedDates) {
      try {
        const dueDate = new Date(dateEntity.normalized);
        if (isNaN(dueDate.getTime())) continue;

        // Only create reminders for future dates
        if (dueDate < new Date()) continue;

        await query(
          `INSERT INTO reminders
             (user_id, document_id, title, description, due_date, entity_type, entity_value)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            userId,
            documentId,
            `📅 ${dateEntity.context.substring(0, 80)}`,
            dateEntity.context,
            dueDate.toISOString(),
            dateEntity.type,
            dateEntity.raw,
          ]
        );
        created++;
      } catch (error) {
        console.warn('Failed to create reminder:', error);
      }
    }

    return created;
  },

  /**
   * Cron job body — scans for reminders due within the next 24 hours.
   * Marks them as notified.
   * TODO: Hook in email/push/in-app notification dispatch here.
   */
  async scanUpcomingReminders(): Promise<void> {
    const upcoming = await query<{
      id: string;
      title: string;
      due_date: string;
      clerk_user_id: string;
    }>(
      `SELECT r.id, r.title, r.due_date, u.clerk_user_id
       FROM reminders r
       JOIN user_profiles u ON r.user_id = u.id
       WHERE r.is_dismissed = FALSE
         AND r.is_notified  = FALSE
         AND r.due_date BETWEEN NOW() AND NOW() + INTERVAL '24 hours'`
    );

    if (upcoming.length === 0) return;

    console.log(`📅 Found ${upcoming.length} upcoming reminder(s)`);

    for (const reminder of upcoming) {
      console.log(
        `   → [${reminder.clerk_user_id}] "${reminder.title}" due ${reminder.due_date}`
      );

      // TODO: dispatch notification (email via Resend, push via web-push, etc.)

      await query(
        'UPDATE reminders SET is_notified = TRUE, updated_at = NOW() WHERE id = $1',
        [reminder.id]
      );
    }
  },
};

/** Register the hourly cron — called once at server startup */
export function startReminderCron(): void {
  cron.schedule(env.REMINDER_CRON_SCHEDULE, async () => {
    console.log(`🔔 Reminder scan [${new Date().toISOString()}]`);
    try {
      await reminderService.scanUpcomingReminders();
    } catch (error) {
      console.error('Reminder cron failed:', error);
    }
  });
}
