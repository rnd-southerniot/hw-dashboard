const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const db = require('../db');
const logger = require('../logger');

function initPassport() {
  passport.use(new GitHubStrategy({
    clientID:     process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL:  process.env.GITHUB_CALLBACK_URL,
    scope: ['read:user', 'read:org'],
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      // Upsert agent record on login
      await db.query(
        `INSERT INTO agents (github_login, name, role)
         VALUES ($1,$2,$3)
         ON CONFLICT (github_login) DO UPDATE SET name = EXCLUDED.name`,
        [profile.username, profile.displayName || profile.username, 'member']
      );
      return done(null, { github_login: profile.username, name: profile.displayName });
    } catch (err) {
      logger.error('OAuth upsert failed', { error: err.message });
      return done(err);
    }
  }));

  passport.serializeUser((user, done) => done(null, user.github_login));
  passport.deserializeUser(async (login, done) => {
    try {
      const { rows } = await db.query('SELECT * FROM agents WHERE github_login=$1', [login]);
      done(null, rows[0] || null);
    } catch (err) {
      done(err);
    }
  });
}

function requireAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ error: 'Authentication required' });
}

module.exports = { initPassport, requireAuth };
