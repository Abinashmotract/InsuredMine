const mongoose = require('mongoose');

const scheduledMessageSchema = new mongoose.Schema({
  message: {
    type: String,
    required: true
  },
  scheduledDay: {
    type: Number,
    required: true,
    min: 0,
    max: 6
  },
  scheduledTime: {
    type: String,
    required: true
  },
  scheduledDateTime: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'inserted'],
    default: 'pending'
  }
}, { timestamps: true });

module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
