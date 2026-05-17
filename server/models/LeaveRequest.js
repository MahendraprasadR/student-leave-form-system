const mongoose = require('mongoose');

const LeaveRequestSchema = new mongoose.Schema({
    student: { type: String, required: true },
    type: { type: String, required: true, enum: ['Leave', 'OD'] },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, default: 'Pending CA' },
    dateSubmitted: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LeaveRequest', LeaveRequestSchema);
