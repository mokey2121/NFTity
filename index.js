require('dotenv').config();
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const User = require('./models/User');
const Nft = require('./models/Nft');
const mongoose = require('mongoose');
const path = require('path');
const bodyParser = require('body-parser');
const methodOverride = require('method-override');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nftify';

// Connect to MongoDB
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000
}).then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

mongoose.connection.on('error', err => console.error('Mongoose connection error event:', err));
mongoose.connection.on('open', () => console.log('Mongoose connection open'));

// view engine
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layout');

// sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'devsecret',
  resave: false,
  saveUninitialized: false
}));

// make current user available in views
app.use(async (req, res, next) => {
  res.locals.currentUser = null;
  if (req.session && req.session.userId) {
    try {
      const u = await User.findById(req.session.userId).select('username email');
      res.locals.currentUser = u;
    } catch (err) {
      console.error('Error loading session user', err);
    }
  }
  next();
});

// middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// routes
const menuRoutes = require('./routes/menu');
const orderRoutes = require('./routes/orders');
const reportRoutes = require('./routes/report');
const authRoutes = require('./routes/auth');
const nftRoutes = require('./routes/nft');
const userRoutes = require('./routes/users');

app.use('/menu', menuRoutes);
app.use('/orders', orderRoutes);
app.use('/report', reportRoutes);
app.use('/auth', authRoutes);
app.use('/nft', nftRoutes);
app.use('/users', userRoutes);

// dev debug endpoint to check DB counts quickly
app.get('/debug/stats', async (req, res) => {
  try {
    const nftCount = await Nft.countDocuments();
    const userCount = await User.countDocuments();
    return res.json({ nfts: nftCount, users: userCount });
  } catch (err) {
    console.error('Debug stats error', err);
    return res.status(500).json({ error: 'failed' });
  }
});

app.get('/', (req, res) => {
  return res.redirect('/nft');
});

app.listen(PORT, () => console.log(`NFTify server listening on port ${PORT}`));
