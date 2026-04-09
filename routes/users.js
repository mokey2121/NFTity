const express = require('express');
const router = express.Router();
const Nft = require('../models/Nft');
const User = require('../models/User');
const { ensureAuth } = require('./auth');

// quick route for current user
router.get('/me/nfts', ensureAuth, async (req, res) => {
  const user = await User.findById(req.session.userId).select('username');
  if (!user) return res.redirect('/auth/login');
  const items = await Nft.find({ owner: req.session.userId }).lean().sort({ createdAt: -1 });
  res.render('users/nfts', { owner: user, items });
});

// view NFTs created by a specific user (public)
router.get('/:id/nfts', async (req, res) => {
  const userId = req.params.id;
  if (userId === 'me') return res.redirect('/users/me/nfts');
  let user;
  try {
    user = await User.findById(userId).select('username');
  } catch (err) {
    return res.redirect('/nft');
  }
  if (!user) return res.redirect('/nft');
  const items = await Nft.find({ owner: userId }).lean().sort({ createdAt: -1 });
  res.render('users/nfts', { owner: user, items });
});

module.exports = router;
