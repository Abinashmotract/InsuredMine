const express = require('express');
const router = express.Router();
const { createScheduledMessage } = require('../controllers/scheduledMessageController');

router.post('/', createScheduledMessage);

module.exports = router;
