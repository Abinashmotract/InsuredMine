const os = require('os');

let previousCpuInfo = null;

const getCpuUsage = () => {
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;

  cpus.forEach((cpu) => {
    const times = cpu.times;
    totalIdle += times.idle;
    totalTick += times.user + times.nice + times.sys + times.idle + times.irq;
  });

  return {
    idle: totalIdle,
    total: totalTick
  };
};

const getCpuUsagePercent = () => {
  const current = getCpuUsage();
  if (!previousCpuInfo) {
    previousCpuInfo = current;
    return 0;
  }

  const idleDelta = current.idle - previousCpuInfo.idle;
  const totalDelta = current.total - previousCpuInfo.total;
  previousCpuInfo = current;

  if (totalDelta === 0) return 0;
  const usagePercent = 100 - (100 * idleDelta / totalDelta);
  return Math.min(100, Math.max(0, usagePercent));
};

const startCpuMonitor = (thresholdPercent = 70, checkIntervalMs = 2000) => {
  const interval = setInterval(() => {
    const usage = getCpuUsagePercent();
    if (usage >= thresholdPercent) {
      console.log(`[CPU Monitor] CPU usage at ${usage.toFixed(1)}% (threshold: ${thresholdPercent}%). Restarting server...`);
      clearInterval(interval);
      process.exit(1);
    }
  }, checkIntervalMs);

  return interval;
};

module.exports = {
  getCpuUsagePercent,
  startCpuMonitor
};
