const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  dob: {
    type: Date,
    required: true
  },
  address: {
    type: String,
    default: '',
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    default: '',
    trim: true
  },
  zipCode: {
    type: String,
    default: '',
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  gender: {
    type: String,
    default: '',
    trim: true
  },
  userType: {
    type: String,
    default: 'N/A',
    trim: true
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
