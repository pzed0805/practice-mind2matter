require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Firm, User } = require('../models');

/**
 * Seed script - creates a demo firm + attorney login so you can explore the API/UI
 * immediately after setup. Run with: npm run seed
 */
async function seed() {
  await connectDB();

  const existingFirm = await Firm.findOne({ name: 'Demo Law Firm' });
  if (existingFirm) {
    console.log('[seed] Demo firm already exists, skipping.');
    await mongoose.disconnect();
    return;
  }

  const firm = await Firm.create({
    name: 'Demo Law Firm',
    contactEmail: 'contact@demolawfirm.test',
    practiceAreas: ['Family Law', 'Estate Planning', 'Immigration', 'General'],
  });

  const passwordHash = await User.hashPassword('password123');
  const attorney = await User.create({
    firm: firm._id,
    name: 'Jordan Avery',
    email: 'attorney@demolawfirm.test',
    passwordHash,
    role: 'Attorney',
    defaultHourlyRate: 350,
  });

  const staff = await User.create({
    firm: firm._id,
    name: 'Sam Rivera',
    email: 'staff@demolawfirm.test',
    passwordHash: await User.hashPassword('password123'),
    role: 'Staff',
    permissions: { viewBillingRates: false, viewTrustFinancialDetail: false, manageFirmSettings: false },
  });

  console.log('[seed] Created firm:', firm.name);
  console.log('[seed] Attorney login -> email: attorney@demolawfirm.test / password: password123');
  console.log('[seed] Staff login    -> email: staff@demolawfirm.test / password: password123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
