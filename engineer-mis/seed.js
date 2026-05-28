/**
 * seed.js — creates initial admin user + sample partners + technologies
 * Run once: npm run seed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './src/models/User.js';

const ADMIN_EMAIL    = 'admin@mis.com';
const ADMIN_PASSWORD = 'Admin@123';

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB\n');

  // Admin user
  const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
  if (existingAdmin) {
    if (!existingAdmin.isVerified || existingAdmin.role !== 'admin') {
      await User.updateOne({ email: ADMIN_EMAIL }, { isVerified: true, role: 'admin' });
      console.log(`Admin fixed:  ${ADMIN_EMAIL}`);
    } else {
      console.log(`Admin already exists: ${ADMIN_EMAIL}`);
    }
  } else {
    await User.create({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin', isVerified: true });
    console.log(`Admin created  →  ${ADMIN_EMAIL}  /  ${ADMIN_PASSWORD}`);
  }

  console.log('\nSeed complete.');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
