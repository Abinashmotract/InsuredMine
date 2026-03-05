const express = require('express');
const router = express.Router();
const { searchByUsername, getAggregatedByUser } = require('../controllers/policyController');

router.get('/search', searchByUsername);
router.get('/aggregated', getAggregatedByUser);

module.exports = router;
