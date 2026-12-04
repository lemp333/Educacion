const express = require('express');
const router = express.Router();
const regionalController = require('../controllers/regionalController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, regionalController.getRegionales);

module.exports = router;
