import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import { createApp } from './src/app.js';

const PORT = process.env.PORT || 5001;

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Engineer MIS running on http://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
