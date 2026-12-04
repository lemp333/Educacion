const db = require('../config/database');

const sesionRepository = {
  async findByGrupo(id_grupo) {
    const res = await db.query(
      `SELECT s.*, mo.numero AS modulo_numero, mo.nombre AS modulo_nombre,
              u.nombre AS educador_nombre, u.correo AS educador_correo
       FROM sesion s
       JOIN modulo mo ON mo.id_modulo = s.id_modulo
       JOIN usuario u ON u.id_usuario = s.id_educador
       WHERE s.id_grupo = $1
       ORDER BY s.fecha ASC, s.hora_inicio ASC`,
      [id_grupo]
    );
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT s.*, g.codigo_grupo, g.modalidad, c.nombre AS curso_nombre,
              mo.numero AS modulo_numero, mo.nombre AS modulo_nombre,
              u.nombre AS educador_nombre, u.correo AS educador_correo
       FROM sesion s
       JOIN grupo g ON g.id_grupo = s.id_grupo
       JOIN curso c ON c.id_curso = s.id_curso
       JOIN modulo mo ON mo.id_modulo = s.id_modulo
       JOIN usuario u ON u.id_usuario = s.id_educador
       WHERE s.id_sesion = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async findByEducador(id_educador, { fecha, estado } = {}) {
    let sql = `
      SELECT s.*, g.codigo_grupo, g.modalidad, c.nombre AS curso_nombre,
             mo.numero AS modulo_numero, mo.nombre AS modulo_nombre,
             (SELECT count(*) FROM asistencia a WHERE a.id_sesion = s.id_sesion)::int AS total_asistentes,
             (SELECT count(*) FROM asistencia a WHERE a.id_sesion = s.id_sesion AND a.estado = 'presente')::int AS presentes,
             (SELECT count(*) FROM asistencia a WHERE a.id_sesion = s.id_sesion AND a.estado = 'ausente')::int AS ausentes,
             (SELECT count(*) FROM asistencia a WHERE a.id_sesion = s.id_sesion AND a.estado = 'pendiente')::int AS pendientes
      FROM sesion s
      JOIN grupo g ON g.id_grupo = s.id_grupo
      JOIN curso c ON c.id_curso = s.id_curso
      JOIN modulo mo ON mo.id_modulo = s.id_modulo
      WHERE s.id_educador = $1
    `;
    const params = [id_educador];
    if (fecha) {
      params.push(fecha);
      sql += ` AND s.fecha = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND s.estado = $${params.length}`;
    }
    sql += ` ORDER BY s.fecha ASC, s.hora_inicio ASC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async create({ id_grupo, id_curso, id_modulo, id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado = 'programada' }) {
    const res = await db.query(
      `INSERT INTO sesion (id_grupo, id_curso, id_modulo, id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [id_grupo, id_curso, id_modulo, id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado]
    );
    return res.rows[0];
  },

  async update(id, { id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado }) {
    const res = await db.query(
      `UPDATE sesion
       SET id_educador = COALESCE($1, id_educador),
           fecha = COALESCE($2, fecha),
           hora_inicio = COALESCE($3, hora_inicio),
           hora_fin = COALESCE($4, hora_fin),
           lugar = COALESCE($5, lugar),
           direccion = COALESCE($6, direccion),
           estado = COALESCE($7, estado),
           updated_at = now()
       WHERE id_sesion = $8
       RETURNING *`,
      [id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado, id]
    );
    return res.rows[0];
  },

  async cerrarSesion(id_sesion) {
    // Calls PostgreSQL procedure cerrar_sesion(p_id_sesion)
    const res = await db.query('SELECT cerrar_sesion($1) AS ausentes', [id_sesion]);
    return res.rows[0].ausentes;
  }
};

module.exports = sesionRepository;
