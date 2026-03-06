CREATE TABLE IF NOT EXISTS inventory (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  category        TEXT,
  purpose         TEXT,
  target_hardware UUID REFERENCES hardware(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'wishlist',
    CONSTRAINT inventory_status CHECK (
      status IN ('wishlist','ordered','received','testing','deployed','cancelled')
    ),
  estimated_date  DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_status ON inventory(status);
