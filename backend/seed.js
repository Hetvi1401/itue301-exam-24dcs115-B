const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const doctorsData = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Nair',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Doctor.deleteMany({});
    const insertedDoctors = await Doctor.insertMany(doctorsData);
    console.log(`Seeded ${insertedDoctors.length} doctors (including 1 unavailable).`);

    const hashedPassword = await bcrypt.hash('Password@123', 10);

    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        name: 'Dr. Ananya Sharma',
        email: 'doctor@medislot.com',
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        name: 'Hetvi Shah',
        email: 'patient@medislot.com',
        password: hashedPassword,
        phone: '9876543211',
        role: 'patient',
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    console.log('Seeded default doctor (doctor@medislot.com) and patient (patient@medislot.com) accounts.');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
