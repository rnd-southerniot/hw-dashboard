-- ═══════════════════════════════════════════════════════
-- Migration 001: hardware
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS hardware (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,
  description   TEXT,
  category      TEXT NOT NULL DEFAULT 'controller',
  -- controller|sensor|actuator|gateway|display|module|robot|drone
  mcu           TEXT,
  framework     TEXT,
  connectivity  TEXT[],
  status        TEXT NOT NULL DEFAULT 'in-progress',
  -- tested|in-progress|planned|deprecated
  github_repo   TEXT,
  firmware_ver  TEXT,
  fuota_ready   BOOLEAN DEFAULT FALSE,
  tags          TEXT[],
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hardware_status   ON hardware(status);
CREATE INDEX IF NOT EXISTS idx_hardware_category ON hardware(category);
CREATE INDEX IF NOT EXISTS idx_hardware_mcu      ON hardware(mcu);

-- ═══════════════════════════════════════════════════════
-- Migration 002: gate_status
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS gate_status (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hardware_id   UUID NOT NULL REFERENCES hardware(id) ON DELETE CASCADE,
  gate_number   INT  NOT NULL,
  gate_name     TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'pending',
  -- pass|fail|pending
  notes         TEXT,
  verified_at   TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hardware_id, gate_number)
);

CREATE INDEX IF NOT EXISTS idx_gate_hardware ON gate_status(hardware_id);

-- ═══════════════════════════════════════════════════════
-- Migration 003: agents
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS agents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_login  TEXT UNIQUE NOT NULL,
  name          TEXT,
  avatar_url    TEXT,
  role          TEXT,
  -- firmware|backend|hardware|devops|lead
  skills        TEXT[],
  last_login    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- Migration 004: projects
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'active',
  -- active|paused|complete
  chirpstack_app  TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_hardware (
  project_id    UUID NOT NULL REFERENCES projects(id)  ON DELETE CASCADE,
  hardware_id   UUID NOT NULL REFERENCES hardware(id)  ON DELETE CASCADE,
  PRIMARY KEY (project_id, hardware_id)
);

CREATE TABLE IF NOT EXISTS project_agents (
  project_id    UUID NOT NULL REFERENCES projects(id)  ON DELETE CASCADE,
  agent_id      UUID NOT NULL REFERENCES agents(id)    ON DELETE CASCADE,
  PRIMARY KEY (project_id, agent_id)
);

-- ═══════════════════════════════════════════════════════
-- Migration 005: inventory
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS inventory (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  category        TEXT,
  purpose         TEXT,
  target_hardware UUID REFERENCES hardware(id),
  status          TEXT NOT NULL DEFAULT 'wishlist',
  -- wishlist|ordered|received|testing|deployed
  estimated_date  DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- Migration 006: sync_log
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS sync_log (
  id            SERIAL PRIMARY KEY,
  synced        INT NOT NULL DEFAULT 0,
  skipped       INT NOT NULL DEFAULT 0,
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
