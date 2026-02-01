const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const LeaveBalance = require('../models/LeaveBalance');
const LeaveType = require('../models/LeaveType');
const User = require('../models/User');

// Get leave balance
router.get('/', authenticate, async (req, res) => {
  try {
    const { employeeId, year } = req.query;
    const targetYear = year || new Date().getFullYear();
    
    let targetEmployeeId = req.user.userId;
    
    // Managers can view other employees' balances
    if (req.user.role === 'Manager' && employeeId) {
      targetEmployeeId = employeeId;
    }
    
    const leaveBalances = await LeaveBalance.find({
      employeeId: targetEmployeeId,
      year: parseInt(targetYear)
    }).populate('leaveTypeId', 'name defaultEntitlementDaysPerYear');
    
    // If no balances exist, create default ones
    if (leaveBalances.length === 0) {
      const leaveTypes = await LeaveType.find();
      const defaultBalances = leaveTypes.map(leaveType => ({
        employeeId: targetEmployeeId,
        leaveTypeId: leaveType._id,
        year: parseInt(targetYear),
        entitlementDays: leaveType.defaultEntitlementDaysPerYear,
        usedDays: 0
      }));
      
      await LeaveBalance.insertMany(defaultBalances);
      
      // Fetch again
      const updatedBalances = await LeaveBalance.find({
        employeeId: targetEmployeeId,
        year: parseInt(targetYear)
      }).populate('leaveTypeId', 'name defaultEntitlementDaysPerYear');
      
      return res.json(updatedBalances);
    }
    
    res.json(leaveBalances);
  } catch (error) {
    console.error('Error fetching leave balances:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get employees for manager
router.get('/employees', authenticate, authorize(['Manager']), async (req, res) => {
  try {
    const employees = await User.find({ role: 'Employee', isActive: true })
      .select('_id fullName email')
      .sort({ fullName: 1 });
    
    res.json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;