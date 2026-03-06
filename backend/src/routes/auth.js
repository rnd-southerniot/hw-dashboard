import { Router } from 'express';
import passport from 'passport';

const router = Router();

// Start GitHub OAuth flow
router.get('/github', passport.authenticate('github'));

// OAuth callback
router.get('/github/callback',
  passport.authenticate('github', { failureRedirect: '/login?error=auth' }),
  (req, res) => {
    res.redirect(process.env.FRONTEND_URL || 'http://localhost:5173');
  }
);

// Current user
router.get('/me', (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ user: null });
  const { id, github_login, name, avatar_url, role, skills } = req.user;
  res.json({ user: { id, github_login, name, avatar_url, role, skills } });
});

// Logout
router.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy();
    res.json({ ok: true });
  });
});

export default router;
