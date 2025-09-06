const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    apiKey: { type: String, unique: true, sparse: true },
    date: { type: Date, default: Date.now }
});

const UserModel = mongoose.model('User', UserSchema);
module.exports = { UserModel };