const mongoose = require('mongoose');

const URLSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    urlCode: { type: String, required: true, unique: true },
    longUrl: { type: String, required: true },
    shortUrl: { type: String, required: true },
    date: { type: Date, default: Date.now }
});

const URLModel = mongoose.model('Url', URLSchema);
module.exports = { URLModel };