require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('JWT_SECRET is missing or too short (min 16 chars). Check backend/.env');
    process.exit(1);
  }
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`SupportHub API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();
