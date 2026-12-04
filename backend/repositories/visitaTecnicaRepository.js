const db = require('../config/database');

const visitaTecnicaRepository = {
  async findAll({ id_comercial, id_educador, id_marca, estado, fecha } = {}) {
    let sql = `
      SELECT sv.*,
             uc.nombre AS comercial_nombre, uc.correo AS comercial_correo,
             ue.nombre AS educador_nombre, ue.correo AS educador_correo,
             m.nombre AS marca_nombre,
             cl.nombre_propietario AS cliente_nombre, cl.telefono AS cliente_telefono, cl.codigo_sap,
             ur.nombre AS revisor_nombre
      FROM solicitud_visita_tecnica sv
      JOIN usuario uc ON uc.id_usuario = sv.id_comercial
      JOIN usuario ue ON ue.id_usuario = sv.id_educador
      JOIN marca m ON m.id_marca = sv.id_marca
      JOIN cliente cl ON cl.id_cliente = sv.id_cliente
      LEFT JOIN usuario ur ON ur.id_usuario = sv.id_administrador_revisor
      WHERE 1=1
    `;
    const params = [];
    if (id_comercial) {
      params.push(id_comercial);
      sql += ` AND sv.id_comercial = $${params.length}`;
    }
    if (id_educador) {
      params.push(id_educador);
      sql += ` AND sv.id_educador = $${params.length}`;
    }
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND sv.id_marca = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND sv.estado = $${params.length}`;
    }
    if (fecha) {
      params.push(fecha);
      sql += ` AND sv.fecha_visita = $${params.length}`;
    }
    sql += ` ORDER BY sv.fecha_visita DESC, sv.hora_inicio ASC`;
    const res = await db.query(sql, params);

    // Attach lines for each solicitud
    for (const sol of res.rows) {
      const lineasRes = await db.query(
        `SELECT lp.* FROM linea_producto lp
         JOIN solicitud_visita_linea svl ON svl.id_linea = lp.id_linea
         WHERE svl.id_solicitud = $1`,
        [sol.id_solicitud]
      );
      sol.lineas = lineasRes.rows;
    }

    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT sv.*,
              uc.nombre AS comercial_nombre, uc.correo AS comercial_correo,
              ue.nombre AS educador_nombre, ue.correo AS educador_correo,
              m.nombre AS marca_nombre,
              cl.nombre_propietario AS cliente_nombre, cl.telefono AS cliente_telefono, cl.codigo_sap,
              ur.nombre AS revisor_nombre
       FROM solicitud_visita_tecnica sv
       JOIN usuario uc ON uc.id_usuario = sv.id_comercial
       JOIN usuario ue ON ue.id_usuario = sv.id_educador
       JOIN marca m ON m.id_marca = sv.id_marca
       JOIN cliente cl ON cl.id_cliente = sv.id_cliente
       LEFT JOIN usuario ur ON ur.id_usuario = sv.id_administrador_revisor
       WHERE sv.id_solicitud = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const sol = res.rows[0];

    const lineasRes = await db.query(
      `SELECT lp.* FROM linea_producto lp
       JOIN solicitud_visita_linea svl ON svl.id_linea = lp.id_linea
       WHERE svl.id_solicitud = $1`,
      [id]
    );
    sol.lineas = lineasRes.rows;

    return sol;
  },

  async checkDisponibilidadEducador(id_educador, fecha, hora_inicio, hora_fin, excludeSolicitudId = null) {
    // 1. Check sesion table
    const sesionCheck = await db.query(
      `SELECT id_sesion, fecha, hora_inicio, hora_fin, lugar, 'sesion' AS tipo
       FROM sesion
       WHERE id_educador = $1 AND fecha = $2 AND estado <> 'cancelada'
         AND (hora_inicio < $4 AND hora_fin > $3)`,
      [id_educador, fecha, hora_inicio, hora_fin]
    );
    if (sesionCheck.rows.length > 0) {
      return { disponible: false, conflicto: sesionCheck.rows[0] };
    }

    // 2. Check approved technical visits
    let solSql = `
      SELECT id_solicitud, fecha_visita, hora_inicio, hora_fin, actividad, 'visita_tecnica' AS tipo
      FROM solicitud_visita_tecnica
      WHERE id_educador = $1 AND fecha_visita = $2 AND estado = 'aprobada'
        AND (hora_inicio < $4 AND hora_fin > $3)
    `;
    const solParams = [id_educador, fecha, hora_inicio, hora_fin];
    if (excludeSolicitudId) {
      solParams.push(excludeSolicitudId);
      solSql += ` AND id_solicitud <> $${solParams.length}`;
    }
    const solCheck = await db.query(solSql, solParams);
    if (solCheck.rows.length > 0) {
      return { disponible: false, conflicto: solCheck.rows[0] };
    }

    return { disponible: true };
  },

  async create({
    id_comercial,
    id_marca,
    id_educador,
    fecha_visita,
    hora_inicio,
    hora_fin,
    id_cliente,
    direccion_cliente,
    actividad,
    accion_tecnica,
    observaciones,
    lineas = []
  }) {
    // Validate dates: no past dates, max 8 calendar days in advance
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const visitDate = new Date(fecha_visita + 'T00:00:00');
    const diffTime = visitDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      throw new Error('No se pueden solicitar visitas con fechas anteriores a la fecha actual.');
    }
    if (diffDays > 8) {
      throw new Error(`Las visitas técnicas solo pueden solicitarse con un máximo de 8 días calendario de anticipación (seleccionaste ${diffDays} días).`);
    }

    // Check educator availability
    const disp = await this.checkDisponibilidadEducador(id_educador, fecha_visita, hora_inicio, hora_fin);
    if (!disp.disponible) {
      throw new Error(`El educador seleccionado ya tiene otra actividad programada en el horario de ${disp.conflicto.hora_inicio.slice(0,5)} a ${disp.conflicto.hora_fin.slice(0,5)}.`);
    }

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const res = await client.query(
        `INSERT INTO solicitud_visita_tecnica
         (id_comercial, id_marca, id_educador, fecha_visita, hora_inicio, hora_fin, id_cliente, direccion_cliente, actividad, accion_tecnica, observaciones, estado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pendiente')
         RETURNING *`,
        [id_comercial, id_marca, id_educador, fecha_visita, hora_inicio, hora_fin, id_cliente, direccion_cliente, actividad, accion_tecnica, observaciones]
      );
      const nueva = res.rows[0];

      if (Array.isArray(lineas) && lineas.length > 0) {
        for (const idLinea of lineas) {
          await client.query(
            `INSERT INTO solicitud_visita_linea (id_solicitud, id_linea) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [nueva.id_solicitud, idLinea]
          );
        }
      }

      await client.query('COMMIT');
      return this.findById(nueva.id_solicitud);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async aprobar(id, { fecha_visita, hora_inicio, hora_fin, id_educador, id_administrador }) {
    const current = await this.findById(id);
    if (!current) throw new Error('Solicitud no encontrada.');
    if (current.estado !== 'pendiente') {
      throw new Error(`La solicitud ya se encuentra en estado '${current.estado}'.`);
    }

    const fechaFinal = fecha_visita || current.fecha_visita.toISOString().split('T')[0];
    const inicioFinal = hora_inicio || current.hora_inicio.slice(0, 5);
    const finFinal = hora_fin || current.hora_fin.slice(0, 5);
    const educadorFinal = id_educador || current.id_educador;

    // Check availability
    const disp = await this.checkDisponibilidadEducador(educadorFinal, fechaFinal, inicioFinal, finFinal, id);
    if (!disp.disponible) {
      throw new Error(`El educador tiene conflicto en ese horario (${disp.conflicto.hora_inicio.slice(0,5)} - ${disp.conflicto.hora_fin.slice(0,5)}).`);
    }

    const res = await db.query(
      `UPDATE solicitud_visita_tecnica
       SET estado = 'aprobada',
           fecha_visita = $1,
           hora_inicio = $2,
           hora_fin = $3,
           id_educador = $4,
           id_administrador_revisor = $5,
           fecha_revision = now(),
           updated_at = now()
       WHERE id_solicitud = $6
       RETURNING *`,
      [fechaFinal, inicioFinal, finFinal, educadorFinal, id_administrador, id]
    );

    return this.findById(res.rows[0].id_solicitud);
  },

  async rechazar(id, { motivo_rechazo, id_administrador }) {
    if (!motivo_rechazo || motivo_rechazo.trim() === '') {
      throw new Error('El motivo de rechazo es obligatorio.');
    }
    const current = await this.findById(id);
    if (!current) throw new Error('Solicitud no encontrada.');

    const res = await db.query(
      `UPDATE solicitud_visita_tecnica
       SET estado = 'rechazada',
           motivo_rechazo = $1,
           id_administrador_revisor = $2,
           fecha_revision = now(),
           updated_at = now()
       WHERE id_solicitud = $3
       RETURNING *`,
      [motivo_rechazo.trim(), id_administrador, id]
    );

    return this.findById(res.rows[0].id_solicitud);
  }
};

module.exports = visitaTecnicaRepository;
