const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const LeaveType = require('../models/LeaveType');

// Get all leave types
router.get('/', authenticate, async (req, res) => {
  try {
    const leaveTypes = await LeaveType.find().sort({ name: 1 });
    res.json(leaveTypes);
  } catch (error) {
    console.error('Error fetching leave types:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get leave type by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const leaveType = await LeaveType.findById(req.params.id);
    if (!leaveType) {
      return res.status(404).json({ error: 'Leave type not found' });
    }
    res.json(leaveType);
  } catch (error) {
    console.error('Error fetching leave type:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
