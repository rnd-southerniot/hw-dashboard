require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const helmet = require('helmet');
const cors = require('cors');
const cron = require('node-cron');
const { createClient } = require('redis');
const RedisStore = require('connect-redis').default;
const { getRedis } = require('./cache');
const { initPassport } = require('./auth/github-oauth');
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Session with Redis store
app.use(session({
  store: new RedisStore({ client: getRedis() }),
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
}));

initPassport();
app.use(passport.initialize());
app.use(passport.session());

// ─── Auth routes ──────────────────────────────────────────────────────────────
app.get('/auth/github', passport.authenticate('github'));
app.get('/auth/github/callback',
  passport.authenticate('github', { failureRedirect: '/login?error=auth' }),
  (req, res) => res.redirect(process.env.FRONTEND_URL || 'http://localhost:5173')
);
app.get('/auth/me', (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Not authenticated' });
  res.json(req.user);
});
app.post('/auth/logout', (req, res) => {
  req.logout(() => res.json({ ok: true }));
});

// ─── API routes ───────────────────────────────────────────────────────────────
// Webhook must be before express.json() to get raw body
const syncRouter = require('./routes/sync');
app.use('/api/webhook', syncRouter);

app.use('/api/hardware',    require('./routes/hardware'));
app.use('/api/projects',    require('./routes/projects'));
app.use('/api/agents',      require('./routes/agents'));
app.use('/api/inventory',   require('./routes/inventory'));
app.use('/api/sync',        syncRouter);
app.use('/api/chirpstack',  require('./routes/chirpstack'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ─── Cron: GitHub sync ────────────────────────────────────────────────────────
const CRON = process.env.GITHUB_SYNC_CRON || '0 */6 * * *';
cron.schedule(CRON, async () => {
  const { syncAllRepos } = require('./github');
  logger.info('Cron: starting GitHub sync');
  try { await syncAllRepos(); } catch (err) { logger.error('Cron sync failed', { error: err.message }); }
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => logger.info(`hw-dashboard backend listening on :${PORT}`));
