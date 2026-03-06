const express = require('express');
const router = express.Router();
const cache = require('../cache');
const github = require('../github');
const { requireAuth } = require('../auth/github-oauth');
const logger = require('../logger');

// POST /api/sync — manual trigger
router.post('/', requireAuth, async (req, res, next) => {
  try {
    res.json({ ok: true, message: 'Sync started' });
    // Run async after response
    github.syncAllRepos().catch(err => logger.error('Manual sync failed', { error: err.message }));
  } catch (err) { next(err); }
});

// GET /api/sync/status
router.get('/status', async (req, res, next) => {
  try {
    const status = await cache.get('github:last_sync');
    res.json(status || { timestamp: null, results: null });
  } catch (err) { next(err); }
});

// POST /api/webhook/github — GitHub push webhook
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const sig = req.headers['x-hub-signature-256'];
    if (!github.validateWebhookSignature(req.body, sig)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
    const event = req.headers['x-github-event'];
    const payload = JSON.parse(req.body);

    if (event === 'push' && payload.repository) {
      res.json({ ok: true });
      // Sync only the pushed repo
      github.syncRepo(payload.repository).catch(err =>
        logger.error('Webhook sync failed', { error: err.message })
      );
    } else {
      res.json({ ok: true, ignored: true });
    }
  } catch (err) { next(err); }
});

module.exports = router;
