const db = require('../config/database');

const certificacionRepository = {
  async findAll({ search, estado = 'vigente' } = {}) {
    let sql = `
      SELECT cert.*,
             ins.id_grupo, ins.id_participante,
             p.nombre AS participante_nombre, p.cedula, p.correo AS participante_correo,
             c.nombre_propietario AS cliente_nombre,
             g.codigo_grupo, g.modalidad,
             cur.nombre AS curso_nombre,
             m.nombre AS marca_nombre
      FROM certificacion cert
      JOIN inscripcion ins ON ins.id_inscripcion = cert.id_inscripcion
      JOIN participante p ON p.id_participante = ins.id_participante
      JOIN cliente c ON c.id_cliente = p.id_cliente
      JOIN grupo g ON g.id_grupo = ins.id_grupo
      JOIN curso cur ON cur.id_curso = g.id_curso
      JOIN marca m ON m.id_marca = cur.id_marca
      WHERE 1=1
    `;
    const params = [];
    if (estado) {
      params.push(estado);
      sql += ` AND cert.estado = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (p.nombre ILIKE $${params.length} OR p.cedula ILIKE $${params.length} OR cert.codigo_certificado ILIKE $${params.length})`;
    }
    sql += ` ORDER BY cert.fecha_emision DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT cert.*,
              ins.id_grupo, ins.id_participante,
              p.nombre AS participante_nombre, p.cedula, p.correo AS participante_correo,
              c.nombre_propietario AS cliente_nombre,
              g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin,
              cur.nombre AS curso_nombre,
              m.nombre AS marca_nombre
       FROM certificacion cert
       JOIN inscripcion ins ON ins.id_inscripcion = cert.id_inscripcion
       JOIN participante p ON p.id_participante = ins.id_participante
       JOIN cliente c ON c.id_cliente = p.id_cliente
       JOIN grupo g ON g.id_grupo = ins.id_grupo
       JOIN curso cur ON cur.id_curso = g.id_curso
       JOIN marca m ON m.id_marca = cur.id_marca
       WHERE cert.id_certificacion = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async findByCodigo(codigo) {
    const res = await db.query(
      `SELECT cert.*,
              ins.id_grupo, ins.id_participante,
              p.nombre AS participante_nombre, p.cedula, p.correo AS participante_correo,
              c.nombre_propietario AS cliente_nombre,
              g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin,
              cur.nombre AS curso_nombre,
              m.nombre AS marca_nombre
       FROM certificacion cert
       JOIN inscripcion ins ON ins.id_inscripcion = cert.id_inscripcion
       JOIN participante p ON p.id_participante = ins.id_participante
       JOIN cliente c ON c.id_cliente = p.id_cliente
       JOIN grupo g ON g.id_grupo = ins.id_grupo
       JOIN curso cur ON cur.id_curso = g.id_curso
       JOIN marca m ON m.id_marca = cur.id_marca
       WHERE upper(cert.codigo_certificado) = upper($1)`,
      [codigo]
    );
    return res.rows[0] || null;
  },

  async findByInscripcion(id_inscripcion) {
    const res = await db.query(
      `SELECT * FROM certificacion WHERE id_inscripcion = $1`,
      [id_inscripcion]
    );
    return res.rows[0] || null;
  },

  async emitir(id_inscripcion) {
    // Note: fn_validar_certificacion will raise exception if 100% attendance is not met.
    const res = await db.query(
      `INSERT INTO certificacion (id_inscripcion)
       VALUES ($1)
       RETURNING *`,
      [id_inscripcion]
    );
    return this.findById(res.rows[0].id_certificacion);
  },

  async anular(id) {
    const res = await db.query(
      `UPDATE certificacion SET estado = 'anulado' WHERE id_certificacion = $1 RETURNING *`,
      [id]
    );
    return res.rows[0];
  }
};

module.exports = certificacionRepository;
