CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS hardware (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,
  description   TEXT DEFAULT '',
  category      TEXT NOT NULL DEFAULT 'controller',
    CONSTRAINT hardware_category CHECK (
      category IN ('controller','sensor','actuator','gateway-node','display','module','robot','drone','infrastructure')
    ),
  mcu           TEXT,
  framework     TEXT,
  connectivity  TEXT[] DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'in-progress',
    CONSTRAINT hardware_status CHECK (
      status IN ('tested','in-progress','planned','deprecated')
    ),
  github_repo   TEXT,
  firmware_ver  TEXT,
  fuota_ready   BOOLEAN DEFAULT FALSE,
  tags          TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hardware_category ON hardware(category);
CREATE INDEX IF NOT EXISTS idx_hardware_status   ON hardware(status);
CREATE INDEX IF NOT EXISTS idx_hardware_mcu      ON hardware(mcu);
