const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../auth/github-oauth');

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT * FROM agents ORDER BY name');
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT * FROM agents WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const agent = rows[0];
    const projects = await db.query(`
      SELECT p.* FROM projects p
      JOIN project_agents pa ON pa.project_id = p.id
      WHERE pa.agent_id=$1`, [agent.id]);
    res.json({ ...agent, projects: projects.rows });
  } catch (err) { next(err); }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { github_login, name, role, skills } = req.body;
    const { rows } = await db.query(
      `INSERT INTO agents (github_login,name,role,skills)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (github_login) DO UPDATE SET name=EXCLUDED.name, role=EXCLUDED.role, skills=EXCLUDED.skills
       RETURNING *`,
      [github_login, name, role || 'member', skills || []]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const { name, role, skills } = req.body;
    const { rows } = await db.query(
      `UPDATE agents SET name=COALESCE($1,name), role=COALESCE($2,role),
         skills=COALESCE($3,skills) WHERE id=$4 RETURNING *`,
      [name, role, skills, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
