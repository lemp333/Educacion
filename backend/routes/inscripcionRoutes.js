const express = require('express');
const router = express.Router();
const inscripcionController = require('../controllers/inscripcionController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, inscripcionController.getInscripciones);
router.get('/:id', optionalAuth, inscripcionController.getInscripcionById);
router.post('/', optionalAuth, inscripcionController.createInscripcion);
router.patch('/:id/cancelar', optionalAuth, inscripcionController.cancelarInscripcion);

module.exports = router;
