-- ─────────────────────────────────────────────────────────────────────────────
-- NeuroBuddy Database Schema
-- Runs automatically via Docker volume mount on first container start
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────────
-- user_profiles
-- Clerk handles auth; we store per-user RAG configuration and profession
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_profiles (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id             VARCHAR(255) UNIQUE NOT NULL,
  email                     VARCHAR(255) NOT NULL DEFAULT '',
  profession                VARCHAR(50)  NOT NULL DEFAULT 'student',

  -- Pro-user custom overrides (NULL = use profession preset defaults)
  custom_embedding_model    VARCHAR(100),
  custom_embedding_dims     INTEGER,
  custom_temperature        FLOAT,
  custom_top_k              INTEGER,
  custom_chunk_size         INTEGER,
  custom_chunk_overlap      INTEGER,
  custom_system_prompt      TEXT,

  is_pro                    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- documents
-- Each uploaded file; tracks ingestion status and Qdrant placement
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  original_filename   VARCHAR(500) NOT NULL,
  file_type           VARCHAR(50)  NOT NULL,
  file_size           BIGINT       NOT NULL,

  -- Ingestion lifecycle
  status              VARCHAR(50)  NOT NULL DEFAULT 'pending',
  -- 'pending' | 'processing' | 'completed' | 'failed'

  -- Set after successful embedding
  qdrant_collection   VARCHAR(100),

  -- Parsed metadata (word count, extracted entities, etc.)
  metadata            JSONB NOT NULL DEFAULT '{}',

  error_message       TEXT,
  created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- ingestion_jobs
-- Mirrors BullMQ jobs for status polling without hitting Redis
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id  UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  bullmq_job_id VARCHAR(255),
  status       VARCHAR(50) NOT NULL DEFAULT 'queued',
  -- 'queued' | 'active' | 'completed' | 'failed'
  attempts     INTEGER NOT NULL DEFAULT 0,
  last_error   TEXT,
  created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- reminders
-- Proactive reminders extracted from document dates/deadlines
-- Scanned by cron every hour; dispatched via in-app or future channels
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reminders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  document_id  UUID REFERENCES documents(id) ON DELETE SET NULL,
  title        VARCHAR(500) NOT NULL,
  description  TEXT,
  due_date     TIMESTAMP,
  entity_type  VARCHAR(50),    -- 'deadline' | 'event' | 'general'
  entity_value TEXT,           -- Raw extracted date string
  is_notified  BOOLEAN NOT NULL DEFAULT FALSE,
  is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_user_profiles_clerk   ON user_profiles(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_documents_user_id     ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status      ON documents(status);
CREATE INDEX IF NOT EXISTS idx_ingestion_document    ON ingestion_jobs(document_id);
CREATE INDEX IF NOT EXISTS idx_reminders_user_id     ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_due_date    ON reminders(due_date);
CREATE INDEX IF NOT EXISTS idx_reminders_notified    ON reminders(is_notified, is_dismissed);
