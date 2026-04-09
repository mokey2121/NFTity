const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
  nft: { type: mongoose.Schema.Types.ObjectId, ref: 'Nft' },
  quantity: { type: Number, default: 1, min: 1 }
});

const OrderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  items: [OrderItemSchema],
  total: { type: Number, default: 0 },
  status: { type: String, enum: ['pending','confirmed','preparing','completed','cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);
