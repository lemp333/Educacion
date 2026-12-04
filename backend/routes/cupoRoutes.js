const express = require('express');
const router = express.Router();
const cupoController = require('../controllers/cupoController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/grupo/:groupId', optionalAuth, cupoController.getCuposByGrupo);
router.get('/vendedor/:vendedorId/todos', optionalAuth, cupoController.getCuposVendedorTodos);
router.get('/vendedor/:vendedorId/colegas', optionalAuth, cupoController.getVendedoresMismaRegional);
router.get('/grupo/:groupId/mi-cupo', optionalAuth, cupoController.getCupoVendedor);
router.post('/asignar', optionalAuth, cupoController.asignarCupos);
router.post('/transferir', optionalAuth, cupoController.transferirCupos);
router.get('/historial', optionalAuth, cupoController.getHistorialTransferencias);

module.exports = router;
