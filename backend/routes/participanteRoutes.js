const express = require('express');
const router = express.Router();
const participanteController = require('../controllers/participanteController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/cedula/:cedula', optionalAuth, participanteController.searchByCedula);
router.get('/', optionalAuth, participanteController.getParticipantes);
router.get('/:id', optionalAuth, participanteController.getParticipanteById);
router.post('/', optionalAuth, participanteController.createParticipante);
router.put('/:id', optionalAuth, participanteController.updateParticipante);

module.exports = router;
