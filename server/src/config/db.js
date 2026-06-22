const mongoose = require('mongoose');

async function connectDB() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/practice365';
    const conn = await mongoose.connect(uri);
    console.log(`[mongo] connected -> ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      console.error('[mongo] connection error:', err.message);
    });
  } catch (err) {
    console.error('[mongo] initial connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
