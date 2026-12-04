const db = require('../config/database');

const informeDiarioRepository = {
  async findAll({ id_educador, id_marca, fecha } = {}) {
    let sql = `
      SELECT id.*,
             ue.nombre AS educador_nombre, ue.correo AS educador_correo,
             m.nombre AS marca_nombre,
             cl.nombre_propietario AS cliente_nombre, cl.codigo_sap, cl.telefono AS cliente_telefono,
             c.nombre AS curso_nombre
      FROM informe_diario id
      JOIN usuario ue ON ue.id_usuario = id.id_educador
      JOIN marca m ON m.id_marca = id.id_marca
      JOIN cliente cl ON cl.id_cliente = id.id_cliente
      LEFT JOIN curso c ON c.id_curso = id.id_curso
      WHERE 1=1
    `;
    const params = [];
    if (id_educador) {
      params.push(id_educador);
      sql += ` AND id.id_educador = $${params.length}`;
    }
    if (id_marca) {
      params.push(id_marca);
      sql += ` AND id.id_marca = $${params.length}`;
    }
    if (fecha) {
      params.push(fecha);
      sql += ` AND id.fecha_actividad = $${params.length}`;
    }
    sql += ` ORDER BY id.fecha_actividad DESC, id.hora_inicio DESC`;
    const res = await db.query(sql, params);

    for (const inf of res.rows) {
      // Vendedores
      const vendRes = await db.query(
        `SELECT u.id_usuario, u.nombre, u.correo FROM usuario u
         JOIN informe_diario_vendedor idv ON idv.id_vendedor = u.id_usuario
         WHERE idv.id_informe = $1`,
        [inf.id_informe]
      );
      inf.vendedores = vendRes.rows;

      // Líneas
      const linRes = await db.query(
        `SELECT lp.* FROM linea_producto lp
         JOIN informe_diario_linea idl ON idl.id_linea = lp.id_linea
         WHERE idl.id_informe = $1`,
        [inf.id_informe]
      );
      inf.lineas = linRes.rows;
    }

    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT id.*,
              ue.nombre AS educador_nombre, ue.correo AS educador_correo,
              m.nombre AS marca_nombre,
              cl.nombre_propietario AS cliente_nombre, cl.codigo_sap, cl.telefono AS cliente_telefono,
              c.nombre AS curso_nombre
       FROM informe_diario id
       JOIN usuario ue ON ue.id_usuario = id.id_educador
       JOIN marca m ON m.id_marca = id.id_marca
       JOIN cliente cl ON cl.id_cliente = id.id_cliente
       LEFT JOIN curso c ON c.id_curso = id.id_curso
       WHERE id.id_informe = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const inf = res.rows[0];

    const vendRes = await db.query(
      `SELECT u.id_usuario, u.nombre, u.correo FROM usuario u
       JOIN informe_diario_vendedor idv ON idv.id_vendedor = u.id_usuario
       WHERE idv.id_informe = $1`,
      [id]
    );
    inf.vendedores = vendRes.rows;

    const linRes = await db.query(
      `SELECT lp.* FROM linea_producto lp
       JOIN informe_diario_linea idl ON idl.id_linea = lp.id_linea
       WHERE idl.id_informe = $1`,
      [id]
    );
    inf.lineas = linRes.rows;

    return inf;
  },

  async create({
    tipo_origen,
    id_sesion = null,
    id_solicitud_visita = null,
    id_marca,
    fecha_actividad,
    id_educador,
    hora_inicio,
    hora_fin,
    id_cliente,
    ciudad,
    clase_cliente = 'Salón de Belleza',
    tipo_cliente = 'Directo',
    tipo_actividad,
    lugar_accion,
    accion_tecnica,
    id_curso = null,
    numero_asistentes = 0,
    numero_modelos = 0,
    tintes_detalle = '',
    ampolletas_detalle = '',
    decolorante_gramos = 0,
    observaciones = '',
    evidencia_foto_1 = null,
    evidencia_foto_2 = null,
    vendedores = [],
    lineas = []
  }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const res = await client.query(
        `INSERT INTO informe_diario (
          tipo_origen, id_sesion, id_solicitud_visita, id_marca, fecha_actividad,
          id_educador, hora_inicio, hora_fin, id_cliente, ciudad, clase_cliente,
          tipo_cliente, tipo_actividad, lugar_accion, accion_tecnica, id_curso,
          numero_asistentes, numero_modelos, tintes_detalle, ampolletas_detalle,
          decolorante_gramos, observaciones, evidencia_foto_1, evidencia_foto_2, estado
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
          $17, $18, $19, $20, $21, $22, $23, $24, 'guardado'
        ) RETURNING *`,
        [
          tipo_origen, id_sesion, id_solicitud_visita, id_marca, fecha_actividad,
          id_educador, hora_inicio, hora_fin, id_cliente, ciudad, clase_cliente,
          tipo_cliente, tipo_actividad, lugar_accion, accion_tecnica, id_curso,
          numero_asistentes, numero_modelos, tintes_detalle, ampolletas_detalle,
          decolorante_gramos, observaciones, evidencia_foto_1, evidencia_foto_2
        ]
      );
      const nuevoInforme = res.rows[0];

      // Multiple vendors
      if (Array.isArray(vendedores) && vendedores.length > 0) {
        for (const idVendedor of vendedores) {
          await client.query(
            `INSERT INTO informe_diario_vendedor (id_informe, id_vendedor) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [nuevoInforme.id_informe, idVendedor]
          );
        }
      }

      // Multiple lines
      if (Array.isArray(lineas) && lineas.length > 0) {
        for (const idLinea of lineas) {
          await client.query(
            `INSERT INTO informe_diario_linea (id_informe, id_linea) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [nuevoInforme.id_informe, idLinea]
          );
        }
      }

      await client.query('COMMIT');
      return this.findById(nuevoInforme.id_informe);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updateAdmin(id, data) {
    // Only administrator can modify an already filed daily report
    const current = await this.findById(id);
    if (!current) throw new Error('Informe no encontrado.');

    const res = await db.query(
      `UPDATE informe_diario
       SET ciudad = COALESCE($1, ciudad),
           clase_cliente = COALESCE($2, clase_cliente),
           tipo_cliente = COALESCE($3, tipo_cliente),
           lugar_accion = COALESCE($4, lugar_accion),
           accion_tecnica = COALESCE($5, accion_tecnica),
           numero_asistentes = COALESCE($6, numero_asistentes),
           numero_modelos = COALESCE($7, numero_modelos),
           tintes_detalle = COALESCE($8, tintes_detalle),
           ampolletas_detalle = COALESCE($9, ampolletas_detalle),
           decolorante_gramos = COALESCE($10, decolorante_gramos),
           observaciones = COALESCE($11, observaciones),
           updated_at = now()
       WHERE id_informe = $12
       RETURNING *`,
      [
        data.ciudad, data.clase_cliente, data.tipo_cliente, data.lugar_accion,
        data.accion_tecnica, data.numero_asistentes, data.numero_modelos,
        data.tintes_detalle, data.ampolletas_detalle, data.decolorante_gramos,
        data.observaciones, id
      ]
    );

    return this.findById(res.rows[0].id_informe);
  }
};

module.exports = informeDiarioRepository;
