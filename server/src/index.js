require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startReminderScheduler } = require('./services/reminderScheduler');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  startReminderScheduler();

  app.listen(PORT, () => {
    console.log(`[server] Practice365 API listening on port ${PORT}`);
  });
}

start();
