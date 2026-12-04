const express = require('express');
const router = express.Router();
const certificacionController = require('../controllers/certificacionController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/validar/:codigo', certificacionController.verifyCertificado);
router.get('/', optionalAuth, certificacionController.getCertificaciones);
router.get('/:id', optionalAuth, certificacionController.getCertificadoById);
router.post('/emitir', optionalAuth, certificacionController.emitirCertificado);
router.patch('/:id/anular', optionalAuth, certificacionController.anularCertificado);

module.exports = router;
