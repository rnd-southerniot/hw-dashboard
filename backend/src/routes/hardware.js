const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../auth/github-oauth');

// GET /api/hardware — list with optional filters
router.get('/', async (req, res, next) => {
  try {
    const { category, mcu, status, search } = req.query;
    let where = [];
    const params = [];
    let i = 1;

    if (category) { where.push(`category=$${i++}`); params.push(category); }
    if (mcu)      { where.push(`mcu ILIKE $${i++}`); params.push(`%${mcu}%`); }
    if (status)   { where.push(`status=$${i++}`); params.push(status); }
    if (search)   { where.push(`(name ILIKE $${i} OR description ILIKE $${i++})`); params.push(`%${search}%`); }

    const sql = `
      SELECT h.*,
        COUNT(gs.id) FILTER (WHERE gs.status='pass') AS gates_pass,
        COUNT(gs.id) AS gates_total
      FROM hardware h
      LEFT JOIN gate_status gs ON gs.hardware_id = h.id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      GROUP BY h.id
      ORDER BY h.updated_at DESC`;

    const { rows } = await db.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/hardware/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT * FROM hardware WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const hw = rows[0];
    const gates = await db.query('SELECT * FROM gate_status WHERE hardware_id=$1 ORDER BY gate_number', [hw.id]);
    res.json({ ...hw, gates: gates.rows });
  } catch (err) { next(err); }
});

// POST /api/hardware
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, description, category, mcu, framework, connectivity,
            status, github_repo, firmware_ver, fuota_ready, tags } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { rows } = await db.query(
      `INSERT INTO hardware (name,slug,description,category,mcu,framework,connectivity,
         status,github_repo,firmware_ver,fuota_ready,tags)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [name,slug,description,category,mcu,framework,connectivity||[],
       status||'in-progress',github_repo,firmware_ver,fuota_ready||false,tags||[]]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// PUT /api/hardware/:id
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const fields = ['name','description','category','mcu','framework','connectivity',
                    'status','github_repo','firmware_ver','fuota_ready','tags'];
    const updates = [];
    const params = [];
    let i = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f}=$${i++}`);
        params.push(req.body[f]);
      }
    }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    updates.push(`updated_at=NOW()`);
    params.push(req.params.id);
    const { rows } = await db.query(
      `UPDATE hardware SET ${updates.join(',')} WHERE id=$${i} RETURNING *`, params
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE /api/hardware/:id (soft delete)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await db.query(`UPDATE hardware SET status='deprecated', updated_at=NOW() WHERE id=$1`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// GET /api/hardware/:id/gates
router.get('/:id/gates', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM gate_status WHERE hardware_id=$1 ORDER BY gate_number', [req.params.id]
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// PUT /api/hardware/:id/gates/:n
router.put('/:id/gates/:n', requireAuth, async (req, res, next) => {
  try {
    const { gate_name, status, notes } = req.body;
    const { rows } = await db.query(
      `INSERT INTO gate_status (hardware_id,gate_number,gate_name,status,notes,verified_at)
       VALUES ($1,$2,$3,$4,$5,NOW())
       ON CONFLICT (hardware_id,gate_number) DO UPDATE SET
         gate_name=EXCLUDED.gate_name, status=EXCLUDED.status,
         notes=EXCLUDED.notes, verified_at=NOW(), updated_at=NOW()
       RETURNING *`,
      [req.params.id, req.params.n, gate_name || `Gate ${req.params.n}`, status, notes]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
