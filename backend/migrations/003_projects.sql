CREATE TABLE IF NOT EXISTS projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'active',
    CONSTRAINT project_status CHECK (status IN ('active','paused','complete','archived')),
  chirpstack_app  TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_hardware (
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  hardware_id   UUID NOT NULL REFERENCES hardware(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, hardware_id)
);
