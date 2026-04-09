const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Nft = require('../models/Nft');
const Transaction = require('../models/Transaction');

router.get('/', async (req, res) => {
  const totalOrders = await Order.countDocuments();
  // total revenue removed — NFTs-only report does not track combined order revenue here

  // no top items for NFTs-only marketplace

  // NFT stats
  const totalNfts = await Nft.countDocuments();
  const nftsForSale = await Nft.countDocuments({ forSale: true });
  const nftsSold = await Transaction.countDocuments();

  res.render('report', { totalOrders, totalNfts, nftsForSale, nftsSold });
});

module.exports = router;
