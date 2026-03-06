import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth/github-oauth.js';

const router = Router();

// Get gates for a hardware item
router.get('/hardware/:hardwareId', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT * FROM gate_status WHERE hardware_id=$1 ORDER BY gate_number`,
      [req.params.hardwareId]
    );
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// Update a gate status
router.put('/hardware/:hardwareId/:gateNumber', requireAuth, async (req, res, next) => {
  try {
    const { gate_name, status, notes } = req.body;
    const { rows } = await query(`
      INSERT INTO gate_status (hardware_id, gate_number, gate_name, status, notes, verified_at, updated_at)
      VALUES ($1,$2,$3,$4,$5, CASE WHEN $4='pass' THEN NOW() ELSE NULL END, NOW())
      ON CONFLICT (hardware_id, gate_number) DO UPDATE SET
        gate_name   = EXCLUDED.gate_name,
        status      = EXCLUDED.status,
        notes       = EXCLUDED.notes,
        verified_at = CASE WHEN EXCLUDED.status='pass' THEN NOW() ELSE gate_status.verified_at END,
        updated_at  = NOW()
      RETURNING *
    `, [req.params.hardwareId, req.params.gateNumber, gate_name, status, notes]);
    res.json(rows[0]);
  } catch (err) { next(err); }
});

export default router;
