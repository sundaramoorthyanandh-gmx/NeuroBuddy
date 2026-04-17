import { app } from './app';
import { env } from './config/env';
import { pool } from './models/db';
import { initializeQdrantCollections } from './services/qdrant.service';
import { startReminderCron } from './services/reminder.service';

async function bootstrap(): Promise<void> {
  console.log('\n🧠 NeuroBuddy API — Starting up...\n');

  try {
    // ── 1. Database ──────────────────────────────────────────────────────────
    await pool.query('SELECT 1');
    console.log('  ✅ PostgreSQL connected');

    // ── 2. Qdrant Collections ────────────────────────────────────────────────
    await initializeQdrantCollections();
    console.log('  ✅ Qdrant collections initialized');

    // ── 3. Reminder Cron ─────────────────────────────────────────────────────
    startReminderCron();
    console.log(`  ✅ Reminder cron scheduled: ${env.REMINDER_CRON_SCHEDULE}`);

    // ── 4. HTTP Server ────────────────────────────────────────────────────────
    app.listen(env.PORT, () => {
      console.log(`\n🚀 API running at http://localhost:${env.PORT}`);
      console.log(`   Environment: ${env.NODE_ENV}`);
      console.log(`   Allowed origin: ${env.CORS_ORIGIN}\n`);
    });
  } catch (error) {
    console.error('\n❌ Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
