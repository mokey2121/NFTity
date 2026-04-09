const express = require('express');
const router = express.Router();
const Nft = require('../models/Nft');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
const User = require('../models/User');
const { ensureAuth } = require('./auth');
// marketplace listing (NFTs only)
router.get('/', async (req, res) => {
  const q = req.query.q || '';
  const nftFilter = q ? { title: new RegExp(q, 'i') } : {};
  const nfts = await Nft.find(nftFilter).populate('owner').lean();
  // sort by createdAt desc
  nfts.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('nft/index', { items: nfts, q });
});

// new NFT (admin)
router.get('/new', ensureAuth, (req, res) => res.render('nft/new'));

router.post('/', ensureAuth, async (req, res) => {
  const { title, description, imageUrl, metadataUrl, price, forSale } = req.body;
  // tokenId assignment simulated: use timestamp + random
  const tokenId = 'T' + Date.now().toString(36) + Math.floor(Math.random()*1000).toString(36);
  const nft = await Nft.create({ title, description, imageUrl, metadataUrl, tokenId, owner: req.session.userId, price: parseFloat(price||0), forSale: !!forSale });
  res.redirect('/nft');
});

// edit NFT (owner)
router.get('/:id/edit', ensureAuth, async (req, res) => {
  const nft = await Nft.findById(req.params.id).populate('owner');
  if (!nft) return res.redirect('/nft');
  if (!nft.owner || nft.owner._id.toString() !== req.session.userId.toString()) return res.status(403).redirect('/nft');
  res.render('nft/edit', { item: nft });
});

// update NFT
router.put('/:id', ensureAuth, async (req, res) => {
  const nft = await Nft.findById(req.params.id);
  if (!nft) return res.redirect('/nft');
  if (!nft.owner || nft.owner.toString() !== req.session.userId.toString()) return res.status(403).redirect('/nft');
  const { title, description, imageUrl, metadataUrl, price, forSale } = req.body;
  nft.title = title;
  nft.description = description;
  nft.imageUrl = imageUrl;
  nft.metadataUrl = metadataUrl;
  nft.price = parseFloat(price || 0);
  nft.forSale = !!forSale;
  await nft.save();
  res.redirect('/nft/' + nft._id);
});

// delete NFT (owner only)
router.delete('/:id', ensureAuth, async (req, res) => {
  try {
    const nft = await Nft.findById(req.params.id);
    if (!nft) return res.redirect('/nft');
    if (!nft.owner || nft.owner.toString() !== req.session.userId.toString()) return res.status(403).redirect('/nft');
    await Nft.findByIdAndDelete(req.params.id);
    // optionally remove related transactions/orders? skipping for now
    return res.redirect('/users/me/nfts');
  } catch (err) {
    console.error('Error deleting NFT', err);
    return res.redirect('/nft');
  }
});

// view single nft
router.get('/:id', async (req, res) => {
  const id = req.params.id;
  const item = await Nft.findById(id).populate('owner');
  if (!item) return res.redirect('/nft');
  item._type = 'nft';
  res.render('nft/show', { item });
});

// buy nft (public) - simulated purchase
router.post('/:id/buy', async (req, res) => {
  if (!req.session || !req.session.userId) return res.redirect('/auth/login');
  const id = req.params.id;
  const nft = await Nft.findById(id);
  if (!nft || !nft.forSale) return res.redirect('/nft');
  const sellerId = nft.owner;
  const buyerId = req.session.userId;
  await Transaction.create({ nft: nft._id, buyer: buyerId, seller: sellerId, price: nft.price });
  // create an Order record for purchase history
  try {
    const buyer = req.session.userId;
    let customerName = 'Guest';
    if (buyer) {
      const u = await User.findById(buyer).select('username email');
      if (u) customerName = u.username || u.email || 'User';
    }
    await Order.create({
      customerName,
      user: buyer,
      items: [{ nft: nft._id, quantity: 1 }],
      total: nft.price || 0,
      status: 'pending'
    });
  } catch (err) {
    console.error('Failed to create order record for NFT purchase', err);
  }
  nft.owner = buyerId;
  nft.forSale = false;
  await nft.save();
  res.redirect('/nft/' + nft._id);
});

module.exports = router;
