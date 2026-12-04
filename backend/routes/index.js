const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const marcaRoutes = require('./marcaRoutes');
const cursoRoutes = require('./cursoRoutes');
const grupoRoutes = require('./grupoRoutes');
const sesionRoutes = require('./sesionRoutes');
const clienteRoutes = require('./clienteRoutes');
const participanteRoutes = require('./participanteRoutes');
const invitacionRoutes = require('./invitacionRoutes');
const inscripcionRoutes = require('./inscripcionRoutes');
const asistenciaRoutes = require('./asistenciaRoutes');
const certificacionRoutes = require('./certificacionRoutes');
const envioRoutes = require('./envioRoutes');
const reporteRoutes = require('./reporteRoutes');

// New v2 routes
const regionalRoutes = require('./regionalRoutes');
const lineaProductoRoutes = require('./lineaProductoRoutes');
const cupoRoutes = require('./cupoRoutes');
const visitaTecnicaRoutes = require('./visitaTecnicaRoutes');
const cronogramaRoutes = require('./cronogramaRoutes');
const informeDiarioRoutes = require('./informeDiarioRoutes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/marcas', marcaRoutes);
router.use('/cursos', cursoRoutes);
router.use('/grupos', grupoRoutes);
router.use('/sesiones', sesionRoutes);
router.use('/clientes', clienteRoutes);
router.use('/participantes', participanteRoutes);
router.use('/invitaciones', invitacionRoutes);
router.use('/inscripciones', inscripcionRoutes);
router.use('/asistencias', asistenciaRoutes);
router.use('/certificaciones', certificacionRoutes);
router.use('/envios', envioRoutes);
router.use('/reportes', reporteRoutes);

// V2 routes
router.use('/regionales', regionalRoutes);
router.use('/lineas', lineaProductoRoutes);
router.use('/cupos', cupoRoutes);
router.use('/visitas-tecnicas', visitaTecnicaRoutes);
router.use('/cronograma', cronogramaRoutes);
router.use('/informes-diarios', informeDiarioRoutes);

// Root health check
router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    version: '2.0.0',
    database: 'cursos_sabama',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
