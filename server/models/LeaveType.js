const mongoose = require('mongoose');

const LeaveTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    enum: ['Annual', 'Sick', 'Unpaid']
  },
  defaultEntitlementDaysPerYear: {
    type: Number,
    required: true,
    min: 0
  }
});

module.exports = mongoose.model('LeaveType', LeaveTypeSchema);