const mongoose = require('mongoose');

const LeaveBalanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  leaveTypeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LeaveType',
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  entitlementDays: {
    type: Number,
    required: true,
    min: 0
  },
  usedDays: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  unique: ['employeeId', 'leaveTypeId', 'year']
});

LeaveBalanceSchema.virtual('remainingDays').get(function() {
  return this.entitlementDays - this.usedDays;
});

module.exports = mongoose.model('LeaveBalance', LeaveBalanceSchema);