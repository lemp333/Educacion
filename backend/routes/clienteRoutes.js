const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/sap/:sap', optionalAuth, clienteController.searchBySap);
router.get('/', optionalAuth, clienteController.getClientes);
router.get('/:id', optionalAuth, clienteController.getClienteById);
router.post('/', optionalAuth, clienteController.createCliente);
router.put('/:id', optionalAuth, clienteController.updateCliente);

module.exports = router;
