require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const { PORT = 5000, MONGO_URI, JWT_SECRET } = process.env;

async function start() {
  if (!MONGO_URI || !JWT_SECRET) {
    throw new Error('MONGO_URI and JWT_SECRET must be set (see .env.example)');
  }
  await connectDB(MONGO_URI);
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
