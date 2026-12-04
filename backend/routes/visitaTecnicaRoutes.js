const express = require('express');
const router = express.Router();
const visitaTecnicaController = require('../controllers/visitaTecnicaController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/disponibilidad', optionalAuth, visitaTecnicaController.checkDisponibilidad);
router.get('/', optionalAuth, visitaTecnicaController.getSolicitudes);
router.get('/:id', optionalAuth, visitaTecnicaController.getSolicitudById);
router.post('/', optionalAuth, visitaTecnicaController.createSolicitud);
router.patch('/:id/aprobar', optionalAuth, visitaTecnicaController.aprobarSolicitud);
router.patch('/:id/rechazar', optionalAuth, visitaTecnicaController.rechazarSolicitud);

module.exports = router;
