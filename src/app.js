const express = require('express');
const multer = require('multer');

const uploadRoutes = require('../routes/upload');
const policyRoutes = require('../routes/policy');
const scheduledMessageRoutes = require('../routes/scheduledMessage');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/upload', uploadRoutes);
app.use('/api/policy', policyRoutes);
app.use('/api/scheduled-messages', scheduledMessageRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

module.exports = app;
