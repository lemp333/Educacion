const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorizeRoles, optionalAuth } = require('../middlewares/authMiddleware');

router.get('/educadores', optionalAuth, userController.getEducadores);
router.get('/vendedores', optionalAuth, userController.getVendedores);

router.get('/', optionalAuth, userController.getUsers);
router.get('/:id', optionalAuth, userController.getUserById);
router.post('/', optionalAuth, userController.createUser);
router.put('/:id', optionalAuth, userController.updateUser);
router.patch('/:id/toggle-active', optionalAuth, userController.toggleActive);

module.exports = router;
