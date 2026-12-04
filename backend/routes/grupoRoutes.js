const express = require('express');
const router = express.Router();
const grupoController = require('../controllers/grupoController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/disponibles', optionalAuth, grupoController.getCursosDisponibles);
router.get('/', optionalAuth, grupoController.getGrupos);
router.get('/:id', optionalAuth, grupoController.getGrupoById);
router.get('/:id/avance', optionalAuth, grupoController.getAvance);
router.get('/:id/participantes-avance', optionalAuth, grupoController.getAvanceParticipantes);
router.post('/', optionalAuth, grupoController.createGrupo);
router.put('/:id', optionalAuth, grupoController.updateGrupo);

module.exports = router;
