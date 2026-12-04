const db = require('../config/database');

const grupoRepository = {
  async findAll({ id_marca, estado, id_curso, id_regional } = {}) {
    let sql = `
      SELECT g.*, 
             c.nombre AS curso_nombre, c.nombre AS curso,
             c.tipo_actividad, c.genera_certificacion,
             m.id_marca, m.nombre AS marca_nombre, m.nombre AS marca,
             reg.nombre AS regional_nombre,
             g.codigo_grupo AS codigo,
             g.cupo AS cupo_maximo,
             (g.estado != 'cancelado') AS activo,
             (SELECT count(*) FROM inscripcion i WHERE i.id_grupo = g.id_grupo AND i.estado = 'confirmada')::int AS inscritos,
             (g.cupo - (SELECT count(*) FROM inscripcion i WHERE i.id_grupo = g.id_grupo AND i.estado = 'confirmada'))::int AS cupos_disponibles
      FROM grupo g
      JOIN curso c ON c.id_curso = g.id_curso
      JOIN marca m ON m.id_marca = c.id_marca
      LEFT JOIN regional reg ON reg.id_regional = g.id_regional
      WHERE 1=1
    `;
    const params = [];
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND c.id_marca = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND g.estado = $${params.length}`;
    }
    if (id_curso) {
      params.push(id_curso);
      sql += ` AND g.id_curso = $${params.length}`;
    }
    if (id_regional) {
      params.push(id_regional);
      sql += ` AND g.id_regional = $${params.length}`;
    }
    sql += ` ORDER BY g.fecha_inicio DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT g.*, c.nombre AS curso_nombre, c.tipo_actividad, c.genera_certificacion,
              m.nombre AS marca_nombre, m.id_marca, reg.nombre AS regional_nombre,
              (SELECT count(*) FROM inscripcion i WHERE i.id_grupo = g.id_grupo AND i.estado = 'confirmada')::int AS inscritos,
              (g.cupo - (SELECT count(*) FROM inscripcion i WHERE i.id_grupo = g.id_grupo AND i.estado = 'confirmada'))::int AS cupos_disponibles
       FROM grupo g
       JOIN curso c ON c.id_curso = g.id_curso
       JOIN marca m ON m.id_marca = c.id_marca
       LEFT JOIN regional reg ON reg.id_regional = g.id_regional
       WHERE g.id_grupo = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const grupo = res.rows[0];

    // Load sesiones
    const sesiones = await db.query(
      `SELECT s.*, mo.numero AS modulo_numero, mo.nombre AS modulo_nombre,
              u.nombre AS educador_nombre, u.correo AS educador_correo
       FROM sesion s
       LEFT JOIN modulo mo ON mo.id_modulo = s.id_modulo
       JOIN usuario u ON u.id_usuario = s.id_educador
       WHERE s.id_grupo = $1
       ORDER BY s.fecha ASC, s.hora_inicio ASC`,
      [id]
    );
    grupo.sesiones = sesiones.rows;

    return grupo;
  },

  async getCursosDisponibles(id_marca, id_regional) {
    let sql = `
      SELECT g.id_grupo, g.codigo_grupo, g.id_curso, c.nombre AS curso, c.tipo_actividad,
             c.id_marca, m.nombre AS marca, g.modalidad, g.estado, g.id_regional, reg.nombre AS regional_nombre,
             g.fecha_inicio, g.fecha_fin, g.cupo,
             count(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada') AS inscritos,
             g.cupo - count(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada') AS cupos_disponibles
      FROM grupo g
      JOIN curso c ON c.id_curso = g.id_curso
      JOIN marca m ON m.id_marca = c.id_marca
      LEFT JOIN regional reg ON reg.id_regional = g.id_regional
      LEFT JOIN inscripcion i ON i.id_grupo = g.id_grupo
      WHERE g.estado = 'abierto'
    `;
    const params = [];
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND c.id_marca = $${params.length}`;
    }
    if (id_regional) {
      params.push(id_regional);
      sql += ` AND (g.id_regional IS NULL OR g.id_regional = $${params.length})`;
    }
    sql += `
      GROUP BY g.id_grupo, c.id_curso, c.nombre, c.tipo_actividad, c.id_marca, m.nombre, reg.nombre
      HAVING (g.cupo - count(i.id_inscripcion) FILTER (WHERE i.estado = 'confirmada')) > 0
      ORDER BY g.fecha_inicio ASC
    `;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async getAvanceGrupo(id_grupo) {
    let sql = `SELECT * FROM v_avance_grupo`;
    const params = [];
    if (id_grupo) {
      params.push(id_grupo);
      sql += ` WHERE id_grupo = $1`;
    }
    const res = await db.query(sql, params);
    return id_grupo ? res.rows[0] : res.rows;
  },

  async getAvanceParticipantes(id_grupo) {
    const res = await db.query(
      `SELECT * FROM v_avance_participante WHERE id_grupo = $1 ORDER BY participante ASC`,
      [id_grupo]
    );
    return res.rows;
  },

  async create({ id_curso, codigo_grupo, modalidad = 'presencial', cupo, fecha_inicio, fecha_fin, id_regional, estado = 'abierto', sesiones = [] }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const grupoRes = await client.query(
        `INSERT INTO grupo (id_curso, codigo_grupo, modalidad, cupo, fecha_inicio, fecha_fin, id_regional, estado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [id_curso, codigo_grupo, modalidad, cupo, fecha_inicio, fecha_fin, id_regional || null, estado]
      );
      const nuevoGrupo = grupoRes.rows[0];

      if (Array.isArray(sesiones) && sesiones.length > 0) {
        // Verificar o crear módulos para este curso para satisfacer sesion_id_modulo_id_curso_fkey
        const modulosRes = await client.query('SELECT id_modulo FROM modulo WHERE id_curso = $1 ORDER BY numero ASC', [id_curso]);
        let validModuloIds = modulosRes.rows.map(r => r.id_modulo);

        if (validModuloIds.length === 0) {
          const defaultMod = await client.query(
            `INSERT INTO modulo (id_curso, numero, nombre, descripcion)
             VALUES ($1, 1, 'Módulo 1: Sesión General', 'Contenido temático de la sesión')
             RETURNING id_modulo`,
            [id_curso]
          );
          validModuloIds = [defaultMod.rows[0].id_modulo];
        }

        for (let i = 0; i < sesiones.length; i++) {
          const ses = sesiones[i];
          let targetModuloId = ses.id_modulo;
          if (!validModuloIds.includes(targetModuloId)) {
            targetModuloId = validModuloIds[i % validModuloIds.length];
          }

          await client.query(
            `INSERT INTO sesion (id_grupo, id_curso, id_modulo, id_educador, fecha, hora_inicio, hora_fin, lugar, direccion, estado)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              nuevoGrupo.id_grupo,
              id_curso,
              targetModuloId,
              ses.id_educador,
              ses.fecha,
              ses.hora_inicio,
              ses.hora_fin,
              ses.lugar || 'Sede Principal',
              ses.direccion || null,
              ses.estado || 'programada'
            ]
          );
        }
      }

      await client.query('COMMIT');
      return nuevoGrupo;
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505' && (err.constraint === 'grupo_codigo_grupo_key' || (err.message && err.message.includes('grupo_codigo_grupo_key')))) {
        throw new Error(`El código de grupo '${codigo_grupo}' ya existe en el sistema. Por favor genera o indica un código diferente.`);
      }
      if (err.constraint === 'sesion_id_educador_tsrange_excl') {
        throw new Error('Conflicto de horario: El educador seleccionado ya tiene otra sesión en esa misma fecha y rango de horas.');
      }
      throw err;
    } finally {
      client.release();
    }
  },

  async update(id, { codigo_grupo, modalidad, cupo, fecha_inicio, fecha_fin, id_regional, estado }) {
    const res = await db.query(
      `UPDATE grupo
       SET codigo_grupo = COALESCE($1, codigo_grupo),
           modalidad = COALESCE($2, modalidad),
           cupo = COALESCE($3, cupo),
           fecha_inicio = COALESCE($4, fecha_inicio),
           fecha_fin = COALESCE($5, fecha_fin),
           id_regional = COALESCE($6, id_regional),
           estado = COALESCE($7, estado),
           updated_at = now()
       WHERE id_grupo = $8
       RETURNING *`,
      [codigo_grupo, modalidad, cupo, fecha_inicio, fecha_fin, id_regional, estado, id]
    );
    return res.rows[0];
  }
};

module.exports = grupoRepository;
