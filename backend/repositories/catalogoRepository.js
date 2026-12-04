const db = require('../config/database');

const catalogoRepository = {
  async getActividadesVisita() {
    const res = await db.query('SELECT * FROM catalogo_actividad_visita WHERE activa = true ORDER BY nombre ASC');
    return res.rows;
  },

  async getAccionesTecnicas() {
    const res = await db.query('SELECT * FROM catalogo_accion_tecnica WHERE activa = true ORDER BY nombre ASC');
    return res.rows;
  }
};

module.exports = catalogoRepository;
