const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');

const createScheduledMessage = async (req, res) => {
  try {
    const { message, day, time } = req.body;
    if (!message || day === undefined || !time) {
      return res.status(400).json({
        success: false,
        message: 'message, day (0-6 for Sun-Sat), and time (HH:MM or HH:MM:SS) are required'
      });
    }

    const dayNum = parseInt(day, 10);
    if (isNaN(dayNum) || dayNum < 0 || dayNum > 6) {
      return res.status(400).json({
        success: false,
        message: 'day must be a number 0-6 (0=Sunday, 1=Monday, ..., 6=Saturday)'
      });
    }

    const [hours, minutes, seconds = 0] = time.split(':').map(x => parseInt(x, 10) || 0);
    if (isNaN(hours) || isNaN(minutes)) {
      return res.status(400).json({
        success: false,
        message: 'time must be in format HH:MM or HH:MM:SS'
      });
    }

    const now = new Date();
    let scheduledDate = new Date(now);
    scheduledDate.setHours(hours, minutes, seconds, 0);

    const currentDay = now.getDay();
    let daysToAdd = (dayNum - currentDay + 7) % 7;
    if (daysToAdd === 0 && (scheduledDate <= now || (hours === now.getHours() && minutes <= now.getMinutes()))) {
      daysToAdd = 7;
    }
    scheduledDate.setDate(scheduledDate.getDate() + daysToAdd);

    const scheduled = await ScheduledMessage.create({
      message,
      scheduledDay: dayNum,
      scheduledTime: time,
      scheduledDateTime: scheduledDate,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Scheduled message created. It will be inserted at the specified day and time.',
      data: {
        id: scheduled._id,
        message: scheduled.message,
        scheduledDay: scheduled.scheduledDay,
        scheduledTime: scheduled.scheduledTime,
        scheduledDateTime: scheduled.scheduledDateTime
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating scheduled message',
      error: error.message
    });
  }
};

module.exports = {
  createScheduledMessage
};
