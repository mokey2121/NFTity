const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const User = require('../models/User');
const Nft = require('../models/Nft');
const Transaction = require('../models/Transaction');
const { ensureAuth } = require('./auth');

// list orders
router.get('/', ensureAuth, async (req, res) => {
  const orders = await Order.find({ user: req.session.userId })
    .populate('items.menuItem')
    .populate('items.nft')
    .sort({ createdAt: -1 });
  res.render('orders/index', { orders });
});

// new order form
router.get('/new', ensureAuth, async (req, res) => {
  const menu = await MenuItem.find({ available: true }).sort({ name: 1 });
  const selectedItem = req.query.item || null;
  const user = await User.findById(req.session.userId).select('username email');
  const customerName = user ? user.username : '';
  res.render('orders/new', { menu, selectedItem, customerName });
});

// create order
router.post('/', ensureAuth, async (req, res) => {
  const { customerName } = req.body;
  let { items = {} } = req.body;
  // normalize items which may come as an object keyed by menuId or as an array
  const normalized = [];
  if (Array.isArray(items)) {
    for (const it of items) {
      if (!it || !it.menuItem) continue;
      normalized.push({ menuItem: it.menuItem, quantity: parseInt(it.quantity || 1, 10) });
    }
  } else if (items && typeof items === 'object') {
    // items like { '<menuId>': { menuItem: '<menuId>', quantity: '2' }, ... }
    for (const key of Object.keys(items)) {
      const it = items[key];
      if (!it) continue;
      // include only when menuItem is present (checkbox checked)
      if (it.menuItem) {
        normalized.push({ menuItem: it.menuItem, quantity: parseInt(it.quantity || 1, 10) });
      }
    }
  }
  // compute total
  let total = 0;
  for (const it of normalized) {
    const mi = await MenuItem.findById(it.menuItem);
    if (mi) total += (mi.price || 0) * (it.quantity || 1);
  }
  await Order.create({ customerName, items: normalized, total, user: req.session.userId });
  res.redirect('/orders');
});

// update status
router.put('/:id/status', ensureAuth, async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return res.redirect('/orders');
  // only owner can change their order
  if (!order.user || order.user.toString() !== req.session.userId.toString()) {
    return res.status(403).redirect('/orders');
  }

  // if cancelling, restore NFT availability/ownership where applicable
  if (status === 'cancelled') {
    for (const it of order.items) {
      if (it.nft) {
        try {
          // find the transaction where this user was the buyer for this nft
          const tx = await Transaction.findOne({ nft: it.nft, buyer: order.user }).sort({ createdAt: -1 });
          const nft = await Nft.findById(it.nft);
          if (nft) {
            if (tx && tx.seller) nft.owner = tx.seller;
            nft.forSale = true;
            await nft.save();
          }
        } catch (err) {
          console.error('Error restoring NFT on cancel:', err);
        }
      }
    }
  }

  order.status = status;
  await order.save();
  res.redirect('/orders');
});

// delete
router.delete('/:id', ensureAuth, async (req, res) => {
  await Order.findByIdAndDelete(req.params.id);
  res.redirect('/orders');
});

module.exports = router;
