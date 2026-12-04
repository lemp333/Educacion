const express = require('express');
const router = express.Router();
const asistenciaController = require('../controllers/asistenciaController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/sesion/:sesionId', optionalAuth, asistenciaController.getAsistenciasBySesion);
router.get('/qr/:qrToken', optionalAuth, asistenciaController.getAsistenciaByQr);
router.post('/escanear-qr', optionalAuth, asistenciaController.registrarQr);
router.post('/manual', optionalAuth, asistenciaController.registrarManual);

module.exports = router;
