const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../auth/github-oauth');

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT p.*,
        COALESCE(json_agg(DISTINCT h.*) FILTER (WHERE h.id IS NOT NULL), '[]') AS hardware,
        COALESCE(json_agg(DISTINCT a.*) FILTER (WHERE a.id IS NOT NULL), '[]') AS agents
      FROM projects p
      LEFT JOIN project_hardware ph ON ph.project_id = p.id
      LEFT JOIN hardware h ON h.id = ph.hardware_id
      LEFT JOIN project_agents pa ON pa.project_id = p.id
      LEFT JOIN agents a ON a.id = pa.agent_id
      GROUP BY p.id ORDER BY p.updated_at DESC`);
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT p.*,
        COALESCE(json_agg(DISTINCT h.*) FILTER (WHERE h.id IS NOT NULL), '[]') AS hardware,
        COALESCE(json_agg(DISTINCT a.*) FILTER (WHERE a.id IS NOT NULL), '[]') AS agents
      FROM projects p
      LEFT JOIN project_hardware ph ON ph.project_id = p.id
      LEFT JOIN hardware h ON h.id = ph.hardware_id
      LEFT JOIN project_agents pa ON pa.project_id = p.id
      LEFT JOIN agents a ON a.id = pa.agent_id
      WHERE p.id=$1 GROUP BY p.id`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, description, status, chirpstack_app, hardware_ids, agent_ids } = req.body;
    const { rows } = await db.query(
      `INSERT INTO projects (name,description,status,chirpstack_app)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [name, description, status || 'active', chirpstack_app]
    );
    const proj = rows[0];
    if (hardware_ids?.length) {
      for (const hid of hardware_ids) {
        await db.query('INSERT INTO project_hardware VALUES ($1,$2) ON CONFLICT DO NOTHING', [proj.id, hid]);
      }
    }
    if (agent_ids?.length) {
      for (const aid of agent_ids) {
        await db.query('INSERT INTO project_agents VALUES ($1,$2) ON CONFLICT DO NOTHING', [proj.id, aid]);
      }
    }
    res.status(201).json(proj);
  } catch (err) { next(err); }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const { name, description, status, chirpstack_app } = req.body;
    const { rows } = await db.query(
      `UPDATE projects SET name=COALESCE($1,name), description=COALESCE($2,description),
         status=COALESCE($3,status), chirpstack_app=COALESCE($4,chirpstack_app), updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [name, description, status, chirpstack_app, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/:id/hardware', requireAuth, async (req, res, next) => {
  try {
    await db.query('INSERT INTO project_hardware VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.params.id, req.body.hardware_id]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.delete('/:id/hardware/:hid', requireAuth, async (req, res, next) => {
  try {
    await db.query('DELETE FROM project_hardware WHERE project_id=$1 AND hardware_id=$2',
      [req.params.id, req.params.hid]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/:id/agents', requireAuth, async (req, res, next) => {
  try {
    await db.query('INSERT INTO project_agents VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.params.id, req.body.agent_id]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
