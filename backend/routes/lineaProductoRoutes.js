const express = require('express');
const router = express.Router();
const lineaProductoController = require('../controllers/lineaProductoController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/catalogos', optionalAuth, lineaProductoController.getCatalogosVisita);
router.get('/', optionalAuth, lineaProductoController.getLineas);

module.exports = router;
