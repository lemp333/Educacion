const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/authMiddleware');

router.post('/login', authController.login);
router.get('/me', authenticate, authController.me);
router.post('/register', authController.register);

module.exports = router;
