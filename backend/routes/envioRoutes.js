const express = require('express');
const router = express.Router();
const envioController = require('../controllers/envioController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, envioController.getEnvios);
router.post('/', optionalAuth, envioController.registrarEnvio);

module.exports = router;
