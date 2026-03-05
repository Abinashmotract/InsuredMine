const connectDatabase = require('../config/database');
const app = require('./app');
const { startCpuMonitor } = require('../services/cpuMonitor');
const { startScheduler } = require('../services/scheduler');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectDatabase();
  startScheduler();
  startCpuMonitor(70, 2000);

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
