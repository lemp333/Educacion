const db = require('../config/database');

const lineaProductoRepository = {
  async findByMarca(id_marca) {
    const res = await db.query(
      `SELECT * FROM linea_producto 
       WHERE activa = true AND ($1::int IS NULL OR id_marca = $1)
       ORDER BY nombre ASC`,
      [id_marca || null]
    );
    return res.rows;
  },

  async findAll() {
    const res = await db.query(
      `SELECT lp.*, m.nombre AS marca_nombre
       FROM linea_producto lp
       JOIN marca m ON m.id_marca = lp.id_marca
       WHERE lp.activa = true
       ORDER BY m.nombre ASC, lp.nombre ASC`
    );
    return res.rows;
  }
};

module.exports = lineaProductoRepository;
