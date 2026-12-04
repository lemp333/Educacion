const express = require('express');
const router = express.Router();
const marcaController = require('../controllers/marcaController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, marcaController.getMarcas);
router.post('/', optionalAuth, marcaController.createMarca);
router.put('/:id', optionalAuth, marcaController.updateMarca);

module.exports = router;
