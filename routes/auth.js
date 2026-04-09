const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// show register
router.get('/register', (req, res) => res.render('auth/register'));

// handle register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) return res.render('auth/register', { error: 'All fields required' });
  try {
    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) return res.render('auth/register', { error: 'User/email already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });
    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.render('auth/register', { error: 'Registration failed' });
  }
});

// show login
router.get('/login', (req, res) => res.render('auth/login'));

// handle login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.render('auth/login', { error: 'All fields required' });
  try {
    const user = await User.findOne({ $or: [{ username }, { email: username }] });
    if (!user) return res.render('auth/login', { error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.render('auth/login', { error: 'Invalid credentials' });
    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.render('auth/login', { error: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// helper
function ensureAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  return res.redirect('/auth/login');
}

module.exports = router;
module.exports.ensureAuth = ensureAuth;
