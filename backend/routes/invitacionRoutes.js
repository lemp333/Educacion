const express = require('express');
const router = express.Router();
const invitacionController = require('../controllers/invitacionController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, invitacionController.getInvitaciones);
router.get('/by-token/:token', optionalAuth, invitacionController.getByToken);
router.get('/by-token/:token/qr-image', optionalAuth, invitacionController.getQrImageByToken);
router.get('/:id', optionalAuth, invitacionController.getInvitacionById);
router.post('/', optionalAuth, invitacionController.createInvitacion);
router.patch('/:id/estado', optionalAuth, invitacionController.updateEstado);

module.exports = router;
