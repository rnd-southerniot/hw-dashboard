/**
 * GitHub Webhook Handler
 * Receives push events and triggers immediate repo sync.
 * Validates X-Hub-Signature-256 using GITHUB_WEBHOOK_SECRET.
 */

import { Router } from 'express';
import crypto from 'crypto';
import { syncRepos } from '../jobs/github-sync.js';

const router = Router();

function verifySignature(payload, signature) {
  if (!process.env.GITHUB_WEBHOOK_SECRET) return true; // skip in dev
  const hmac = crypto.createHmac('sha256', process.env.GITHUB_WEBHOOK_SECRET);
  hmac.update(payload);
  const digest = `sha256=${hmac.digest('hex')}`;
  try {
    return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
  } catch {
    return false;
  }
}

router.post('/github', async (req, res) => {
  const sig = req.headers['x-hub-signature-256'];
  if (!verifySignature(req.body, sig)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const event = req.headers['x-github-event'];
  const payload = JSON.parse(req.body.toString());

  res.json({ ok: true, event });

  // Trigger sync asynchronously for push events
  if (event === 'push' && payload.repository) {
    const repoName = payload.repository.name;
    const owner = payload.repository.owner?.login;
    if (owner === process.env.GITHUB_USERNAME) {
      console.log(`[webhook] Push to ${repoName} — triggering sync`);
      syncRepos().catch(err => console.error('[webhook sync]', err.message));
    }
  }
});

export default router;
