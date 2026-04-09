require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nftify';

const User = require('./models/User');
const Nft = require('./models/Nft');

async function main() {
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB for seeding');

  // cleanup (be careful)
  await Nft.deleteMany({});
  // remove demo users if present so seeding is idempotent
  await User.deleteMany({ username: { $in: ['admin', 'buyer', 'demo'] } });

  // create demo users
  const adminPass = await bcrypt.hash('adminpass', 10);
  const buyerPass = await bcrypt.hash('buyerpass', 10);
  const admin = await User.create({ username: 'admin', email: 'admin@example.com', password: adminPass });
  const buyer = await User.create({ username: 'buyer', email: 'buyer@example.com', password: buyerPass });

  // no menu items — marketplace is NFTs-only
  const createdMenu = [];

  // sample NFTs
  const nftItems = [
    {
      title: 'Nebula #1',
      description: 'A colorful nebula generative art piece.',
      imageUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80',
      metadataUrl: 'https://example.com/metadata/nebula1.json',
      tokenId: 'N' + (Date.now()+0).toString(36) + 'a',
      owner: admin._id,
      price: 100,
      forSale: true
    },
    {
      title: 'Crypto Kitty #42',
      description: 'Cute collectible cat avatar.',
      imageUrl: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=800&q=80',
      metadataUrl: 'https://example.com/metadata/kitty42.json',
      tokenId: 'N' + (Date.now()+1).toString(36) + 'b',
      owner: admin._id,
      price: 50,
      forSale: true
    },
    {
      title: 'Abstract Lines',
      description: 'Minimal generative lines.',
      imageUrl: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=1200&q=80',
      metadataUrl: 'https://example.com/metadata/lines.json',
      tokenId: 'N' + (Date.now()+2).toString(36) + 'c',
      owner: buyer._id,
      price: 0,
      forSale: false
    }
  ];

  // add three more demo NFTs
  const moreNfts = [
    {
      title: 'Solar Flare',
      description: 'Energetic sunburst with vibrant colors.',
      imageUrl: 'https://images.unsplash.com/photo-1503264116251-35a269479413?w=1200&q=80',
      metadataUrl: 'https://example.com/metadata/solarflare.json',
      tokenId: 'N' + (Date.now()+3).toString(36) + 'd',
      owner: admin._id,
      price: 250,
      forSale: true
    },
    {
      title: 'Pixel Planet',
      description: 'Retro pixel art planet collectible.',
      imageUrl: 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=1200&q=80',
      metadataUrl: 'https://example.com/metadata/pixelplanet.json',
      tokenId: 'N' + (Date.now()+4).toString(36) + 'e',
      owner: buyer._id,
      price: 30,
      forSale: true
    },
    {
      title: 'Sakura Dream',
      description: 'Soft cherry blossom inspired generative print.',
      imageUrl: 'https://images.unsplash.com/photo-1504198453319-5ce911bafcde?w=1200&q=80',
      metadataUrl: 'https://example.com/metadata/sakura.json',
      tokenId: 'N' + (Date.now()+5).toString(36) + 'f',
      owner: admin._id,
      price: 75,
      forSale: true
    }
  ];

  nftItems.push(...moreNfts);

  const createdNfts = await Nft.insertMany(nftItems);

  console.log('Seed complete:');
  console.log('  Users:', [admin.username, buyer.username]);
  console.log('  Menu items: 0 (marketplace is NFTs-only)');
  console.log('  NFTs:', createdNfts.length);

  await mongoose.disconnect();
  console.log('Disconnected.');
}

main().catch(err => {
  console.error('Seeding error', err);
  process.exit(1);
});
