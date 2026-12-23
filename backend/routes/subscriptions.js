const express = require('express');
const router = express.Router();
const { auth } = require('../middlewares/auth');
const controller = require('../controllers/subscriptionController');
const { rateLimit } = require('../middlewares/rateLimit');

// RESTful API endpoints - all protected.
// Named routes must come before /:id.
router.get('/', auth, controller.list);
router.post('/', auth, controller.create);
router.get('/analytics', auth, controller.analytics);
router.get('/upcoming', auth, controller.upcoming);
router.post('/reminders/run', auth, controller.runReminders);
router.post('/parse-chat', auth, rateLimit({ windowMs: 15 * 60 * 1000, max: 60, keyPrefix: 'parse-chat' }), controller.parseChat);
router.get('/:id', auth, controller.getById);
router.put('/:id', auth, controller.update);
router.patch('/:id', auth, controller.update);
router.delete('/:id', auth, controller.remove);

module.exports = router;
