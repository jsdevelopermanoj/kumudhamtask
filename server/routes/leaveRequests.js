const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const LeaveRequest = require('../models/LeaveRequest');
const LeaveBalance = require('../models/LeaveBalance');
const User = require('../models/User');
const mongoose = require('mongoose');

// Get all leave requests with pagination and filters
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      page = 1,
      pageSize = 10,
      status,
      employeeId,
      startDate,
      endDate,
      search
    } = req.query;
    
    const skip = (page - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);
    
    let query = {};
    
    // Role-based filtering
    if (req.user.role === 'Employee') {
      query.employeeId = req.user.userId;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }
    
    if (status) query.status = status;
    
    if (startDate && endDate) {
      query.$or = [
        { fromDate: { $gte: new Date(startDate), $lte: new Date(endDate) } },
        { toDate: { $gte: new Date(startDate), $lte: new Date(endDate) } }
      ];
    }
    
    // Search by employee name
    if (search) {
      const users = await User.find({
        fullName: { $regex: search, $options: 'i' }
      }).select('_id');
      
      query.employeeId = { $in: users.map(u => u._id) };
    }
    
    const [leaveRequests, total] = await Promise.all([
      LeaveRequest.find(query)
        .populate('employeeId', 'fullName email')
        .populate('leaveTypeId', 'name')
        .populate('managerId', 'fullName')
        .sort({ submittedOn: -1 })
        .skip(skip)
        .limit(limit),
      LeaveRequest.countDocuments(query)
    ]);
    
    res.json({
      leaveRequests,
      pagination: {
        page: parseInt(page),
        pageSize: limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create leave request
router.post('/', authenticate, async (req, res) => {
  try {
    const { leaveTypeId, fromDate, toDate, reason } = req.body;
    
    // Validation
    if (!leaveTypeId || !fromDate || !toDate || !reason) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(leaveTypeId)) {
      return res.status(400).json({ error: 'Invalid leave type' });
    }
    
    if (reason.length < 10) {
      return res.status(400).json({ error: 'Reason must be at least 10 characters' });
    }
    
    const from = new Date(fromDate);
    const to = new Date(toDate);
    
    if (from > to) {
      return res.status(400).json({ error: 'From date must be before or equal to To date' });
    }
    
    // Check for past dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (from < today) {
      return res.status(400).json({ error: 'Cannot request leave for past dates' });
    }
    
    // Calculate days (including weekends for simplicity)
    const timeDiff = to.getTime() - from.getTime();
    const days = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    
    // Check for overlapping requests
    const overlapping = await LeaveRequest.findOne({
      employeeId: req.user.userId,
      status: { $in: ['Pending', 'Approved'] },
      $or: [
        { fromDate: { $lte: to }, toDate: { $gte: from } }
      ]
    });
    
    if (overlapping) {
      return res.status(400).json({ 
        error: 'Overlapping leave request exists',
        conflictingRequestId: overlapping._id 
      });
    }
    
    // Check leave balance
    const currentYear = new Date().getFullYear();
    const leaveBalance = await LeaveBalance.findOne({
      employeeId: req.user.userId,
      leaveTypeId,
      year: currentYear
    });
    
    if (leaveBalance) {
      const remaining = leaveBalance.entitlementDays - leaveBalance.usedDays;
      if (remaining < days) {
        return res.status(400).json({ 
          error: `Insufficient leave balance. Available: ${remaining} days` 
        });
      }
    }
    
    // Create leave request
    const leaveRequest = new LeaveRequest({
      employeeId: req.user.userId,
      leaveTypeId,
      fromDate: from,
      toDate: to,
      days,
      reason,
      status: 'Pending'
    });
    
    await leaveRequest.save();
    
    const populatedRequest = await LeaveRequest.findById(leaveRequest._id)
      .populate('employeeId', 'fullName email')
      .populate('leaveTypeId', 'name');
    
    res.status(201).json(populatedRequest);
  } catch (error) {
    console.error('Error creating leave request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update leave request
router.put('/:id', authenticate, async (req, res) => {
  try {
    const leaveRequest = await LeaveRequest.findById(req.params.id);
    
    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }
    
    // Check permissions
    if (leaveRequest.employeeId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized to edit this request' });
    }
    
    if (leaveRequest.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending requests can be edited' });
    }
    
    const { fromDate, toDate, reason } = req.body;
    
    // Validation
    if (reason && reason.length < 10) {
      return res.status(400).json({ error: 'Reason must be at least 10 characters' });
    }
    
    if (fromDate && toDate) {
      const from = new Date(fromDate);
      const to = new Date(toDate);
      
      if (from > to) {
        return res.status(400).json({ error: 'From date must be before or equal to To date' });
      }
      
      // Check for past dates
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (from < today) {
        return res.status(400).json({ error: 'Cannot request leave for past dates' });
      }
      
      leaveRequest.fromDate = from;
      leaveRequest.toDate = to;
      
      // Recalculate days
      const timeDiff = to.getTime() - from.getTime();
      leaveRequest.days = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    }
    
    if (reason) leaveRequest.reason = reason;
    leaveRequest.lastModifiedOn = new Date();
    
    await leaveRequest.save();
    
    const populatedRequest = await LeaveRequest.findById(leaveRequest._id)
      .populate('employeeId', 'fullName email')
      .populate('leaveTypeId', 'name');
    
    res.json(populatedRequest);
  } catch (error) {
    console.error('Error updating leave request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approve/Decline leave request
router.put('/:id/status', authenticate, authorize(['Manager']), async (req, res) => {
  try {
    const { status, managerComment } = req.body;
    
    if (!['Approved', 'Declined'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    if (!managerComment) {
      return res.status(400).json({ error: 'Manager comment is required' });
    }
    
    const leaveRequest = await LeaveRequest.findById(req.params.id);
    
    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }
    
    if (leaveRequest.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending requests can be approved/declined' });
    }
    
    // Update leave request
    leaveRequest.status = status;
    leaveRequest.managerId = req.user.userId;
    leaveRequest.managerComment = managerComment;
    leaveRequest.lastModifiedOn = new Date();
    
    // If approved, update leave balance
    if (status === 'Approved') {
      const currentYear = new Date().getFullYear();
      
      await LeaveBalance.findOneAndUpdate(
        {
          employeeId: leaveRequest.employeeId,
          leaveTypeId: leaveRequest.leaveTypeId,
          year: currentYear
        },
        { $inc: { usedDays: leaveRequest.days } },
        { upsert: true }
      );
    }
    
    await leaveRequest.save();
    
    // Create notification
    const Notification = require('../models/Notification');
    await Notification.create({
      userId: leaveRequest.employeeId,
      message: `Your leave request has been ${status.toLowerCase()} by ${req.user.fullName}`
    });
    
    const populatedRequest = await LeaveRequest.findById(leaveRequest._id)
      .populate('employeeId', 'fullName email')
      .populate('leaveTypeId', 'name')
      .populate('managerId', 'fullName');
    
    res.json(populatedRequest);
  } catch (error) {
    console.error('Error updating leave status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Withdraw leave request
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const leaveRequest = await LeaveRequest.findById(req.params.id);
    
    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }
    
    if (leaveRequest.employeeId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized to withdraw this request' });
    }
    
    if (leaveRequest.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending requests can be withdrawn' });
    }
    
    leaveRequest.status = 'Withdrawn';
    leaveRequest.lastModifiedOn = new Date();
    
    await leaveRequest.save();
    
    res.json({ message: 'Leave request withdrawn successfully' });
  } catch (error) {
    console.error('Error withdrawing leave request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get overlapping requests
router.get('/overlap-check', authenticate, async (req, res) => {
  try {
    const { fromDate, toDate, excludeId } = req.query;
    
    if (!fromDate || !toDate) {
      return res.status(400).json({ error: 'From date and To date are required' });
    }
    
    const from = new Date(fromDate);
    const to = new Date(toDate);
    
    let query = {
      employeeId: req.user.userId,
      status: { $in: ['Pending', 'Approved'] },
      $or: [
        { fromDate: { $lte: to }, toDate: { $gte: from } }
      ]
    };
    
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    
    const overlapping = await LeaveRequest.find(query)
      .select('_id fromDate toDate status')
      .sort({ fromDate: 1 });
    
    res.json({ overlapping });
  } catch (error) {
    console.error('Error checking overlap:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export CSV
router.get('/export', authenticate, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and End date are required' });
    }
    
    let query = {};
    
    // Role-based filtering
    if (req.user.role === 'Employee') {
      query.employeeId = req.user.userId;
    }
    
    query.$or = [
      { fromDate: { $gte: new Date(startDate), $lte: new Date(endDate) } },
      { toDate: { $gte: new Date(startDate), $lte: new Date(endDate) } }
    ];
    
    const leaveRequests = await LeaveRequest.find(query)
      .populate('employeeId', 'fullName email')
      .populate('leaveTypeId', 'name')
      .populate('managerId', 'fullName')
      .sort({ fromDate: 1 });
    
    // Convert to CSV
    const csvHeader = 'Employee,Leave Type,From Date,To Date,Days,Reason,Status,Manager,Submitted On\n';
    const csvRows = leaveRequests.map(req => {
      return [
        `"${req.employeeId.fullName}"`,
        req.leaveTypeId.name,
        req.fromDate.toISOString().split('T')[0],
        req.toDate.toISOString().split('T')[0],
        req.days,
        `"${req.reason.replace(/"/g, '""')}"`,
        req.status,
        req.managerId ? req.managerId.fullName : '',
        req.submittedOn.toISOString()
      ].join(',');
    }).join('\n');
    
    const csv = csvHeader + csvRows;
    
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', `attachment; filename=leave-requests-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get leave request by ID (must be after /export and /overlap-check routes)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const leaveRequest = await LeaveRequest.findById(req.params.id)
      .populate('employeeId', 'fullName email')
      .populate('leaveTypeId', 'name defaultEntitlementDaysPerYear')
      .populate('managerId', 'fullName');
    
    if (!leaveRequest) {
      return res.status(404).json({ error: 'Leave request not found' });
    }
    
    // Check permission - employee can only view their own, manager can view all
    if (leaveRequest.employeeId._id.toString() !== req.user.userId && req.user.role !== 'Manager') {
      return res.status(403).json({ error: 'Not authorized to view this request' });
    }
    
    res.json(leaveRequest);
  } catch (error) {
    console.error('Error fetching leave request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;