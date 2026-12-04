const db = require('../config/database');

const cursoRepository = {
  async findAll({ id_marca, estado, tipo_actividad } = {}) {
    let sql = `
      SELECT c.*, m.nombre AS marca_nombre,
             (SELECT count(*) FROM modulo mo WHERE mo.id_curso = c.id_curso)::int AS total_modulos,
             (SELECT count(*) FROM grupo g WHERE g.id_curso = c.id_curso)::int AS total_grupos
      FROM curso c
      JOIN marca m ON m.id_marca = c.id_marca
      WHERE 1=1
    `;
    const params = [];
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND c.id_marca = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND c.estado = $${params.length}`;
    }
    if (tipo_actividad) {
      params.push(tipo_actividad);
      sql += ` AND c.tipo_actividad = $${params.length}`;
    }
    sql += ` ORDER BY c.created_at DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT c.*, m.nombre AS marca_nombre
       FROM curso c
       JOIN marca m ON m.id_marca = c.id_marca
       WHERE c.id_curso = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const curso = res.rows[0];

    const modulos = await db.query(
      `SELECT * FROM modulo WHERE id_curso = $1 ORDER BY numero ASC`,
      [id]
    );
    curso.modulos = modulos.rows;

    const grupos = await db.query(
      `SELECT * FROM v_ocupacion_grupo WHERE id_curso = $1 ORDER BY fecha_inicio DESC`,
      [id]
    );
    curso.grupos = grupos.rows;

    return curso;
  },

  async create({
    id_marca,
    nombre,
    descripcion,
    estado = 'activo',
    tipo_actividad = 'curso',
    genera_certificacion = true,
    modulos = []
  }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // If tipo_actividad is demostrativo, it NEVER generates certification
      const certFinal = tipo_actividad === 'demostrativo' ? false : (genera_certificacion ?? true);

      const cursoRes = await client.query(
        `INSERT INTO curso (id_marca, nombre, descripcion, estado, tipo_actividad, genera_certificacion)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [id_marca, nombre, descripcion, estado, tipo_actividad, certFinal]
      );
      const nuevoCurso = cursoRes.rows[0];

      // Only 'curso' requires modules; for taller and demostrativo modules are optional
      if (Array.isArray(modulos) && modulos.length > 0) {
        for (let i = 0; i < modulos.length; i++) {
          const mod = modulos[i];
          const num = mod.numero || (i + 1);
          await client.query(
            `INSERT INTO modulo (id_curso, numero, nombre, descripcion)
             VALUES ($1, $2, $3, $4)`,
            [nuevoCurso.id_curso, num, mod.nombre, mod.descripcion || null]
          );
        }
      }

      await client.query('COMMIT');
      return nuevoCurso;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async update(id, { nombre, descripcion, estado, tipo_actividad, genera_certificacion }) {
    const certFinal = tipo_actividad === 'demostrativo' ? false : genera_certificacion;
    const res = await db.query(
      `UPDATE curso
       SET nombre = COALESCE($1, nombre),
           descripcion = COALESCE($2, descripcion),
           estado = COALESCE($3, estado),
           tipo_actividad = COALESCE($4, tipo_actividad),
           genera_certificacion = COALESCE($5, genera_certificacion)
       WHERE id_curso = $6
       RETURNING *`,
      [nombre, descripcion, estado, tipo_actividad, certFinal, id]
    );
    return res.rows[0];
  },

  async addModulo(id_curso, { numero, nombre, descripcion }) {
    const res = await db.query(
      `INSERT INTO modulo (id_curso, numero, nombre, descripcion)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id_curso, numero, nombre, descripcion]
    );
    return res.rows[0];
  },

  async getModulos(id_curso) {
    const res = await db.query(
      `SELECT * FROM modulo WHERE id_curso = $1 ORDER BY numero ASC`,
      [id_curso]
    );
    return res.rows;
  }
};

module.exports = cursoRepository;
