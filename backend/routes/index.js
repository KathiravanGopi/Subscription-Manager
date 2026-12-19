const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

function health(req, res) {
  res.json({
    status: 'ok',
    service: 'subscription-management-backend',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}

router.get('/', health);
router.get('/health', health);

module.exports = router;
