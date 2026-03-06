const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../auth/github-oauth');

router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const sql = `SELECT i.*, h.name AS target_hardware_name
                 FROM inventory i
                 LEFT JOIN hardware h ON h.id = i.target_hardware
                 ${status ? 'WHERE i.status=$1' : ''}
                 ORDER BY i.created_at DESC`;
    const { rows } = await db.query(sql, status ? [status] : []);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, category, purpose, target_hardware, status, estimated_date, notes } = req.body;
    const { rows } = await db.query(
      `INSERT INTO inventory (name,category,purpose,target_hardware,status,estimated_date,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name, category, purpose, target_hardware, status || 'wishlist', estimated_date, notes]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const { name, category, purpose, target_hardware, status, estimated_date, notes } = req.body;
    const { rows } = await db.query(
      `UPDATE inventory SET
         name=COALESCE($1,name), category=COALESCE($2,category),
         purpose=COALESCE($3,purpose), target_hardware=COALESCE($4,target_hardware),
         status=COALESCE($5,status), estimated_date=COALESCE($6,estimated_date),
         notes=COALESCE($7,notes), updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [name, category, purpose, target_hardware, status, estimated_date, notes, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await db.query('DELETE FROM inventory WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
