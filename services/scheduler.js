const cron = require('node-cron');
const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');

const startScheduler = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const pending = await ScheduledMessage.find({
        status: 'pending',
        scheduledDateTime: { $lte: now }
      });

      for (const sm of pending) {
        await Message.create({ message: sm.message });
        sm.status = 'inserted';
        await sm.save();
      }
    } catch (err) {
      console.error('[Scheduler] Error processing scheduled messages:', err.message);
    }
  });
  console.log('[Scheduler] Scheduled message processor started (runs every minute)');
};

module.exports = { startScheduler };
