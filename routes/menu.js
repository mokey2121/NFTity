const express = require('express');
const router = express.Router();
const MenuItem = require('../models/MenuItem');
const { ensureAuth } = require('./auth');

// Redirect menu root to marketplace
router.get('/', (req, res) => {
  return res.redirect('/nft');
});

// new form
router.get('/new', ensureAuth, (req, res) => res.render('menu/new'));

// create
router.post('/', ensureAuth, async (req, res) => {
  const { name, description, price, category, available, imageUrl, tags } = req.body;
  const tagsArr = typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(tags) ? tags : []);
  await MenuItem.create({ name, description, price: parseFloat(price||0), category, available: !!available, imageUrl, tags: tagsArr });
  res.redirect('/menu');
});

// edit form
router.get('/:id/edit', ensureAuth, async (req, res) => {
  const item = await MenuItem.findById(req.params.id);
  if (!item) return res.redirect('/menu');
  res.render('menu/edit', { item });
});

// update
router.put('/:id', ensureAuth, async (req, res) => {
  const { name, description, price, category, available, imageUrl, tags } = req.body;
  const tagsArr = typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(tags) ? tags : []);
  await MenuItem.findByIdAndUpdate(req.params.id, { name, description, price: parseFloat(price||0), category, available: !!available, imageUrl, tags: tagsArr });
  res.redirect('/menu');
});

// delete
router.delete('/:id', ensureAuth, async (req, res) => {
  await MenuItem.findByIdAndDelete(req.params.id);
  res.redirect('/menu');
});

module.exports = router;
