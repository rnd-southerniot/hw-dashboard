CREATE TABLE IF NOT EXISTS gate_status (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hardware_id   UUID NOT NULL REFERENCES hardware(id) ON DELETE CASCADE,
  gate_number   INT NOT NULL,
  gate_name     TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'pending',
    CONSTRAINT gate_status_check CHECK (status IN ('pass','fail','pending')),
  notes         TEXT,
  verified_at   TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hardware_id, gate_number)
);

CREATE INDEX IF NOT EXISTS idx_gate_status_hardware ON gate_status(hardware_id);
