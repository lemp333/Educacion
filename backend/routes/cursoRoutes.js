const express = require('express');
const router = express.Router();
const cursoController = require('../controllers/cursoController');
const { optionalAuth } = require('../middlewares/authMiddleware');

router.get('/', optionalAuth, cursoController.getCursos);
router.get('/:id', optionalAuth, cursoController.getCursoById);
router.post('/', optionalAuth, cursoController.createCurso);
router.put('/:id', optionalAuth, cursoController.updateCurso);
router.post('/:id/modulos', optionalAuth, cursoController.addModulo);

module.exports = router;
