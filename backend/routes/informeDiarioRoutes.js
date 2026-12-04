const express = require('express');
const router = express.Router();
const informeDiarioController = require('../controllers/informeDiarioController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, informeDiarioController.getInformes);
router.get('/:id', optionalAuth, informeDiarioController.getInformeById);
router.post('/', optionalAuth, informeDiarioController.createInforme);
router.put('/:id', optionalAuth, informeDiarioController.updateAdmin);

module.exports = router;
