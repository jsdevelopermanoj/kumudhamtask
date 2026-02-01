const mongoose = require('mongoose');

const LeaveRequestSchema = new mongoose.Schema({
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
  fromDate: {
    type: Date,
    required: true
  },
  toDate: {
    type: Date,
    required: true,
    validate: {
      validator: function(value) {
        return value >= this.fromDate;
      },
      message: 'To date must be greater than or equal to From date'
    }
  },
  days: {
    type: Number,
    required: true,
    min: 0.5
  },
  reason: {
    type: String,
    required: true,
    minlength: 10
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Declined', 'Withdrawn'],
    default: 'Pending'
  },
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  managerComment: {
    type: String
  },
  submittedOn: {
    type: Date,
    default: Date.now
  },
  lastModifiedOn: {
    type: Date,
    default: Date.now
  }
});

LeaveRequestSchema.index({ employeeId: 1 });
LeaveRequestSchema.index({ status: 1 });
LeaveRequestSchema.index({ submittedOn: -1 });
LeaveRequestSchema.index({ fromDate: 1, toDate: 1 });

module.exports = mongoose.model('LeaveRequest', LeaveRequestSchema);