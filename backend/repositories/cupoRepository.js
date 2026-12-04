const db = require('../config/database');

const cupoRepository = {
  async getCuposByGrupo(id_grupo) {
    const res = await db.query(
      `SELECT cv.*, u.nombre AS vendedor_nombre, u.correo AS vendedor_correo,
              reg.nombre AS regional_nombre, g.codigo_grupo, c.nombre AS curso_nombre
       FROM cupo_vendedor cv
       JOIN usuario u ON u.id_usuario = cv.id_vendedor
       LEFT JOIN regional reg ON reg.id_regional = u.id_regional
       JOIN grupo g ON g.id_grupo = cv.id_grupo
       JOIN curso c ON c.id_curso = g.id_curso
       WHERE cv.id_grupo = $1
       ORDER BY u.nombre ASC`,
      [id_grupo]
    );
    return res.rows;
  },

  async getCupoVendedor(id_grupo, id_vendedor) {
    const res = await db.query(
      `SELECT cv.*, g.codigo_grupo, c.nombre AS curso_nombre
       FROM cupo_vendedor cv
       JOIN grupo g ON g.id_grupo = cv.id_grupo
       JOIN curso c ON c.id_curso = g.id_curso
       WHERE cv.id_grupo = $1 AND cv.id_vendedor = $2`,
      [id_grupo, id_vendedor]
    );
    return res.rows[0] || null;
  },

  async getCuposVendedorTodos(id_vendedor) {
    const res = await db.query(
      `SELECT cv.*, g.codigo_grupo, g.fecha_inicio, g.fecha_fin, g.modalidad,
              c.nombre AS curso_nombre, c.tipo_actividad, m.nombre AS marca_nombre,
              reg.nombre AS regional_nombre
       FROM cupo_vendedor cv
       JOIN grupo g ON g.id_grupo = cv.id_grupo
       JOIN curso c ON c.id_curso = g.id_curso
       JOIN marca m ON m.id_marca = c.id_marca
       LEFT JOIN regional reg ON reg.id_regional = g.id_regional
       WHERE cv.id_vendedor = $1 AND g.estado = 'abierto'
       ORDER BY g.fecha_inicio ASC`,
      [id_vendedor]
    );
    return res.rows;
  },

  async asignarCupos({ id_grupo, id_vendedor, cupos_asignados }) {
    // Upsert quota
    const res = await db.query(
      `INSERT INTO cupo_vendedor (id_grupo, id_vendedor, cupos_asignados, cupos_disponibles)
       VALUES ($1, $2, $3, $3)
       ON CONFLICT (id_grupo, id_vendedor) DO UPDATE
       SET cupos_asignados = $3,
           cupos_disponibles = EXCLUDED.cupos_disponibles + ($3 - cupo_vendedor.cupos_asignados),
           updated_at = now()
       RETURNING *`,
      [id_grupo, id_vendedor, cupos_asignados]
    );
    return res.rows[0];
  },

  async transferirCupos({ id_grupo, id_vendedor_origen, id_vendedor_destino, cantidad, motivo = '' }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      if (id_vendedor_origen === id_vendedor_destino) {
        throw new Error('No puedes transferirte cupos a ti mismo.');
      }

      if (cantidad <= 0) {
        throw new Error('La cantidad a transferir debe ser mayor a 0.');
      }

      // Check both vendors belong to the same regional
      const origUserRes = await client.query('SELECT id_usuario, nombre, id_regional FROM usuario WHERE id_usuario = $1', [id_vendedor_origen]);
      const destUserRes = await client.query('SELECT id_usuario, nombre, id_regional FROM usuario WHERE id_usuario = $2', [id_vendedor_destino]);

      const origUser = origUserRes.rows[0];
      const destUser = destUserRes.rows[0];

      if (!origUser || !destUser) {
        throw new Error('Uno o ambos vendedores no existen.');
      }

      if (!origUser.id_regional || !destUser.id_regional || origUser.id_regional !== destUser.id_regional) {
        throw new Error('La transferencia solo se permite entre vendedores de la misma regional.');
      }

      // Check sender quota available with lock
      const saldoOrigRes = await client.query(
        'SELECT * FROM cupo_vendedor WHERE id_grupo = $1 AND id_vendedor = $2 FOR UPDATE',
        [id_grupo, id_vendedor_origen]
      );
      const saldoOrig = saldoOrigRes.rows[0];
      if (!saldoOrig || saldoOrig.cupos_disponibles < cantidad) {
        throw new Error(`Saldo insuficiente: solo tienes ${saldoOrig ? saldoOrig.cupos_disponibles : 0} cupo(s) disponible(s).`);
      }

      // Deduct from sender
      await client.query(
        `UPDATE cupo_vendedor
         SET cupos_disponibles = cupos_disponibles - $1,
             updated_at = now()
         WHERE id_grupo = $2 AND id_vendedor = $3`,
        [cantidad, id_grupo, id_vendedor_origen]
      );

      // Add to receiver (upsert if they don't have record for this group)
      await client.query(
        `INSERT INTO cupo_vendedor (id_grupo, id_vendedor, cupos_asignados, cupos_disponibles)
         VALUES ($1, $2, $3, $3)
         ON CONFLICT (id_grupo, id_vendedor) DO UPDATE
         SET cupos_disponibles = cupo_vendedor.cupos_disponibles + $3,
             cupos_asignados = cupo_vendedor.cupos_asignados + $3,
             updated_at = now()`,
        [id_grupo, id_vendedor_destino, cantidad]
      );

      // Register in transferencia_cupo history
      const transRes = await client.query(
        `INSERT INTO transferencia_cupo (id_grupo, id_vendedor_origen, id_vendedor_destino, cantidad, motivo)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [id_grupo, id_vendedor_origen, id_vendedor_destino, cantidad, motivo]
      );

      await client.query('COMMIT');
      return transRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getHistorialTransferencias({ id_grupo, id_vendedor } = {}) {
    let sql = `
      SELECT tc.*,
             uo.nombre AS vendedor_origen_nombre, uo.correo AS vendedor_origen_correo,
             ud.nombre AS vendedor_destino_nombre, ud.correo AS vendedor_destino_correo,
             g.codigo_grupo, c.nombre AS curso_nombre
      FROM transferencia_cupo tc
      JOIN usuario uo ON uo.id_usuario = tc.id_vendedor_origen
      JOIN usuario ud ON ud.id_usuario = tc.id_vendedor_destino
      JOIN grupo g ON g.id_grupo = tc.id_grupo
      JOIN curso c ON c.id_curso = g.id_curso
      WHERE 1=1
    `;
    const params = [];
    if (id_grupo) {
      params.push(id_grupo);
      sql += ` AND tc.id_grupo = $${params.length}`;
    }
    if (id_vendedor) {
      params.push(id_vendedor);
      sql += ` AND (tc.id_vendedor_origen = $${params.length} OR tc.id_vendedor_destino = $${params.length})`;
    }
    sql += ` ORDER BY tc.fecha DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  }
};

module.exports = cupoRepository;
