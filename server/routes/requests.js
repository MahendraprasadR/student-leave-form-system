const express = require('express');
const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');
const router = express.Router();
const twilio = require('twilio');

const twilioClient = new twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Create new request
router.post('/', async (req, res) => {
    try {
        const newReq = new LeaveRequest(req.body);
        const savedReq = await newReq.save();
        res.status(201).json(savedReq);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Get requests based on user/role filter
router.get('/', async (req, res) => {
    try {
        const { username, status } = req.query;
        let query = {};

        if (username) query.student = username;
        if (status) query.status = status;

        const requests = await LeaveRequest.find(query).sort({ dateSubmitted: -1 });

        // Map _id to id for frontend parity
        const formattedReqs = requests.map(req => ({
            id: req._id,
            student: req.student,
            type: req.type,
            startDate: req.startDate,
            endDate: req.endDate,
            reason: req.reason,
            status: req.status,
            dateSubmitted: req.dateSubmitted
        }));

        res.json(formattedReqs);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Update request status
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const request = await LeaveRequest.findById(req.params.id);
        if (!request) return res.status(404).json({ message: 'Request not found' });

        request.status = status;
        await request.save();

        let smsSent = false;
        let parentMobile = null;

        const sendSMS = async (to, bodyMessage) => {
            const formattedNumber = to.startsWith('+') ? to : '+91' + to;
            try {
                await twilioClient.messages.create({
                    body: bodyMessage,
                    to: formattedNumber,
                    from: process.env.TWILIO_PHONE_NUMBER
                });
                console.log(`[TWILIO SUCCESS] Live SMS sent to ${formattedNumber}`);
            } catch (err) {
                console.error(`[TWILIO ERROR] Failed to send SMS: ${err.message}`);
            }
        };

        // 1) Leave -> CA (Pending Mentor string means CA just approved it)
        if (request.type === 'Leave' && status === 'Pending Mentor') {
            const student = await User.findOne({ username: request.student });
            if (student && student.parentMobile) {
                console.log(`\n=========================================\n🚨 [SMS API TRIGGER] Leave Approvd!\n📱 To: ${student.parentMobile}\n📝 MSG: Your ward ${student.name} has been approved for LEAVE by their Class Advisor.\n=========================================\n`);
                await sendSMS(student.parentMobile, `MKCE Portal: Your ward ${student.name} has been approved for LEAVE by their Class Advisor.`);
                smsSent = true;
                parentMobile = student.parentMobile;
            }
        } 
        // 2) OD -> Mentor (Pending HOD string means Mentor just approved it)
        else if (request.type === 'OD' && status === 'Pending HOD') {
            const student = await User.findOne({ username: request.student });
            if (student && student.parentMobile) {
                console.log(`\n=========================================\n🚨 [SMS API TRIGGER] OD Approvd!\n📱 To: ${student.parentMobile}\n📝 MSG: Your ward ${student.name} has been approved for ON-DUTY by their Mentor.\n=========================================\n`);
                await sendSMS(student.parentMobile, `MKCE Portal: Your ward ${student.name} has been approved for ON-DUTY by their Mentor.`);
                smsSent = true;
                parentMobile = student.parentMobile;
            }
        }

        res.json({ message: 'Status updated successfully', request, smsSent, mobile: parentMobile });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
