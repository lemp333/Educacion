const express = require('express');
const router = express.Router();
const reporteController = require('../controllers/reporteController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/dashboard', optionalAuth, reporteController.getDashboard);
router.get('/avance-general', optionalAuth, reporteController.getAvanceGeneral);

module.exports = router;
