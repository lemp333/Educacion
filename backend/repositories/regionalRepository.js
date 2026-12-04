const db = require('../config/database');

const regionalRepository = {
  async findAll() {
    const res = await db.query('SELECT * FROM regional WHERE activa = true ORDER BY nombre ASC');
    return res.rows;
  },

  async findById(id) {
    const res = await db.query('SELECT * FROM regional WHERE id_regional = $1', [id]);
    return res.rows[0] || null;
  }
};

module.exports = regionalRepository;
