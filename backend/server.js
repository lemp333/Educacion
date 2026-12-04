const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pool } = require('./config/database');
const { seedInitialData } = require('./config/seed');
const apiRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging simple
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.originalUrl.startsWith('/api')) {
      console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// API Routes
app.use('/api', apiRoutes);

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'Cursos Sabama API Backend',
    version: '1.0.0',
    database: 'cursos_sabama',
    docs: '/api/health'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled API Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Error interno del servidor.'
  });
});

// Start server
async function startServer() {
  try {
    // Test DB connection
    const dbTest = await pool.query('SELECT current_database(), version()');
    console.log(`Conectado exitosamente a PostgreSQL: ${dbTest.rows[0].current_database}`);

    // Seed base users and brands if empty
    await seedInitialData();

    app.listen(PORT, () => {
      console.log(`Servidor Express corriendo en http://localhost:${PORT}`);
      console.log(`API disponible en http://localhost:${PORT}/api`);
    });
  } catch (err) {
    console.error('Error al iniciar el servidor backend:', err);
    process.exit(1);
  }
}

startServer();

module.exports = app;
