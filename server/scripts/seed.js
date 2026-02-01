const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const LeaveType = require('../models/LeaveType');
const LeaveBalance = require('../models/LeaveBalance');
const LeaveRequest = require('../models/LeaveRequest');

const seedDatabase = async () => {
  try {
    console.log('🚀 Starting database seed...');
    
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leave-management';
    console.log(`📡 Connecting to: ${mongoURI}`);
    
    await mongoose.connect(mongoURI);
    
    console.log('✅ MongoDB Connected!');
    
    // ===== CLEAR DATA =====
    console.log('\n🗑️  Clearing old data...');
    await User.deleteMany({});
    await LeaveType.deleteMany({});
    await LeaveBalance.deleteMany({});
    await LeaveRequest.deleteMany({});
    console.log('✅ Old data cleared');
    
    // ===== CREATE LEAVE TYPES =====
    console.log('\n📋 Creating leave types...');
    const leaveTypes = await LeaveType.insertMany([
      { name: 'Annual', defaultEntitlementDaysPerYear: 18 },
      { name: 'Sick', defaultEntitlementDaysPerYear: 12 },
      { name: 'Unpaid', defaultEntitlementDaysPerYear: 0 }
    ]);
    
    console.log(`✅ Created ${leaveTypes.length} leave types`);
    console.log('📝 Types:', leaveTypes.map(lt => lt.name).join(', '));
    
    // ===== CREATE USERS =====
    console.log('\n👥 Creating users...');
    const password = await bcrypt.hash('password123', 10);
    
    const users = await User.insertMany([
      {
        email: 'developermanoj1603@gmail.com',
        password: password,
        fullName: 'Manoj',
        role: 'Employee',
        isActive: true
      },
      {
        email: 'sree@gmail.com',
        password: password,
        fullName: 'Sree',
        role: 'Employee',
        isActive: true
      },
      {
        email: 'Kumar@gmail.com',
        password: password,
        fullName: 'Kumar',
        role: 'Manager',
        isActive: true
      }
    ]);
    
    console.log(`✅ Created ${users.length} users`);
    
    // Fetch the users from database
    const manoj = await User.findOne({ email: 'developermanoj1603@gmail.com' });
    const sree = await User.findOne({ email: 'sree@gmail.com' });
    const kumar = await User.findOne({ email: 'Kumar@gmail.com' });
    
    if (!manoj || !sree || !kumar) {
      throw new Error('Failed to create or find users properly');
    }
    
    console.log(`📌 Manoj ID: ${manoj._id}`);
    console.log(`📌 Sree ID: ${sree._id}`);
    console.log(`📌 Kumar ID: ${kumar._id}`);
    
    // ===== CREATE LEAVE BALANCES =====
    console.log('\n💰 Creating leave balances...');
    const currentYear = new Date().getFullYear();
    
    const leaveBalances = await LeaveBalance.insertMany([
      // Manoj's balances
      {
        employeeId: manoj._id,
        leaveTypeId: leaveTypes[0]._id,
        year: currentYear,
        entitlementDays: 18,
        usedDays: 2
      },
      {
        employeeId: manoj._id,
        leaveTypeId: leaveTypes[1]._id,
        year: currentYear,
        entitlementDays: 12,
        usedDays: 0
      },
      // Sree's balances
      {
        employeeId: sree._id,
        leaveTypeId: leaveTypes[0]._id,
        year: currentYear,
        entitlementDays: 18,
        usedDays: 0
      },
      {
        employeeId: sree._id,
        leaveTypeId: leaveTypes[1]._id,
        year: currentYear,
        entitlementDays: 12,
        usedDays: 1
      }
    ]);
    
    console.log(`✅ Created ${leaveBalances.length} leave balances`);
    
    // ===== CREATE LEAVE REQUESTS =====
    console.log('\n📅 Creating leave requests...');
    
    // Future dates for pending requests
    const fromDate1 = new Date();
    fromDate1.setDate(fromDate1.getDate() + 7);
    
    const toDate1 = new Date(fromDate1);
    toDate1.setDate(toDate1.getDate() + 2);
    
    // Another future date for Sree
    const fromDate2 = new Date();
    fromDate2.setDate(fromDate2.getDate() + 14);
    
    const toDate2 = new Date(fromDate2);
    toDate2.setDate(toDate2.getDate() + 3);
    
    const leaveRequests = await LeaveRequest.insertMany([
      // Manoj's leave requests
      {
        employeeId: manoj._id,
        leaveTypeId: leaveTypes[0]._id,
        fromDate: fromDate1,
        toDate: toDate1,
        days: 3,
        reason: 'Family vacation to visit grandparents',
        status: 'Pending',
        submittedOn: new Date()
      },
      {
        employeeId: manoj._id,
        leaveTypeId: leaveTypes[1]._id,
        fromDate: new Date('2024-01-15'),
        toDate: new Date('2024-01-16'),
        days: 2,
        reason: 'Sick leave with doctor appointment',
        status: 'Approved',
        managerId: kumar._id,
        managerComment: 'Approved as per policy',
        submittedOn: new Date('2024-01-10'),
        lastModifiedOn: new Date('2024-01-11')
      },
      // Sree's leave requests
      {
        employeeId: sree._id,
        leaveTypeId: leaveTypes[0]._id,
        fromDate: fromDate2,
        toDate: toDate2,
        days: 4,
        reason: 'Attending cousin wedding in hometown',
        status: 'Pending',
        submittedOn: new Date()
      },
      {
        employeeId: sree._id,
        leaveTypeId: leaveTypes[1]._id,
        fromDate: new Date('2024-02-10'),
        toDate: new Date('2024-02-10'),
        days: 1,
        reason: 'Fever and cold, visited doctor',
        status: 'Approved',
        managerId: kumar._id,
        managerComment: 'Get well soon',
        submittedOn: new Date('2024-02-09'),
        lastModifiedOn: new Date('2024-02-09')
      }
    ]);
    
    console.log(`✅ Created ${leaveRequests.length} leave requests`);
    
    // ===== FINAL SUCCESS MESSAGE =====
    console.log('\n🎉 ' + '='.repeat(50));
    console.log('✅ DATABASE SEEDED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('\n📋 TEST CREDENTIALS:');
    console.log('-' .repeat(30));
    console.log('👨‍💼 EMPLOYEES:');
    console.log('1. Manoj');
    console.log('   Email:    developermanoj1603@gmail.com');
    console.log('   Password: password123');
    console.log('   Role:     Employee');
    console.log('\n2. Sree');
    console.log('   Email:    sree@gmail.com');
    console.log('   Password: password123');
    console.log('   Role:     Employee');
    console.log('\n👨‍💼 MANAGER:');
    console.log('3. Kumar');
    console.log('   Email:    Kumar@gmail.com');
    console.log('   Password: password123');
    console.log('   Role:     Manager');
    console.log('\n' + '='.repeat(50));
    console.log('📊 DATA CREATED:');
    console.log('- 3 Users (2 Employees, 1 Manager)');
    console.log('- 3 Leave Types');
    console.log('- 4 Leave Balances');
    console.log('- 4 Leave Requests');
    console.log('='.repeat(50));
    console.log('\n🚀 Next Steps:');
    console.log('1. Start server: npm start');
    console.log('2. Open browser: http://localhost:3000');
    console.log('3. Login with any credentials above');
    console.log('='.repeat(50) + '\n');
    
    // Close connection
    await mongoose.disconnect();
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ ' + '='.repeat(50));
    console.error('ERROR SEEDING DATABASE:');
    console.error('='.repeat(50));
    console.error('Message:', error.message);
    console.error('\nStack Trace:');
    console.error(error.stack);
    console.error('\n' + '='.repeat(50));
    
    // Debug info
    console.log('\n🔍 DEBUG INFO:');
    console.log('- MongoDB URI:', process.env.MONGODB_URI);
    console.log('- Models loaded:', 
      User ? 'User ✓' : 'User ✗',
      LeaveType ? 'LeaveType ✓' : 'LeaveType ✗'
    );
    
    process.exit(1);
  }
};

// Run the seed
seedDatabase();