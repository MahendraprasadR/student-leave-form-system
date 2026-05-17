const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, required: true, enum: ['Student', 'CA', 'Mentor', 'HOD'] },
    studentType: { type: String, enum: ['Hosteller', 'Day Scholar'] },
    parentMobile: { type: String }
});

module.exports = mongoose.model('User', UserSchema);
