const express = require('express');
const router = express.Router();
const sesionController = require('../controllers/sesionController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/educador', optionalAuth, sesionController.getSesionesEducador);
router.get('/grupo/:groupId', optionalAuth, sesionController.getSesionesByGrupo);
router.get('/:id', optionalAuth, sesionController.getSesionById);
router.post('/', optionalAuth, sesionController.createSesion);
router.put('/:id', optionalAuth, sesionController.updateSesion);
router.post('/:id/cerrar', optionalAuth, sesionController.cerrarSesion);

module.exports = router;
