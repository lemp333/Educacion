const express = require('express');
const router = express.Router();
const cronogramaController = require('../controllers/cronogramaController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/educador/:educadorId', optionalAuth, cronogramaController.getCronogramaEducador);
router.get('/educador', optionalAuth, cronogramaController.getCronogramaEducador);
router.get('/coordinador', optionalAuth, cronogramaController.getCronogramaCoordinador);

module.exports = router;
