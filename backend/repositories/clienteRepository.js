const db = require('../config/database');

const clienteRepository = {
  async findAll({ search, es_cliente, solicita_contacto, id_vendedor } = {}) {
    let sql = `
      SELECT c.*,
             u.nombre AS vendedor_nombre,
             (SELECT count(*) FROM participante p WHERE p.id_cliente = c.id_cliente)::int AS total_participantes,
             (SELECT count(*) FROM invitacion inv WHERE inv.id_cliente = c.id_cliente)::int AS total_invitaciones
      FROM cliente c
      LEFT JOIN usuario u ON u.id_usuario = c.id_vendedor
      WHERE 1=1
    `;
    const params = [];
    if (id_vendedor) {
      params.push(parseInt(id_vendedor, 10));
      sql += ` AND c.id_vendedor = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (c.nombre_propietario ILIKE $${params.length} OR c.codigo_sap ILIKE $${params.length} OR c.telefono ILIKE $${params.length} OR c.correo ILIKE $${params.length})`;
    }
    if (es_cliente !== undefined && es_cliente !== null) {
      params.push(es_cliente === true || es_cliente === 'true');
      sql += ` AND c.es_cliente = $${params.length}`;
    }
    if (solicita_contacto !== undefined && solicita_contacto !== null) {
      params.push(solicita_contacto === true || solicita_contacto === 'true');
      sql += ` AND c.solicita_contacto = $${params.length}`;
    }
    sql += ` ORDER BY c.nombre_propietario ASC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query('SELECT * FROM cliente WHERE id_cliente = $1', [id]);
    if (!res.rows[0]) return null;
    const cliente = res.rows[0];

    // Load participantes
    const partRes = await db.query(
      `SELECT p.*, ce.nombre AS contacto_emergencia_nombre, ce.parentesco AS contacto_emergencia_parentesco, ce.telefono AS contacto_emergencia_telefono
       FROM participante p
       LEFT JOIN contacto_emergencia ce ON ce.id_participante = p.id_participante
       WHERE p.id_cliente = $1
       ORDER BY p.nombre ASC`,
      [id]
    );
    cliente.participantes = partRes.rows;

    return cliente;
  },

  async findBySap(codigo_sap) {
    if (!codigo_sap) return null;
    const res = await db.query('SELECT * FROM cliente WHERE codigo_sap = $1', [codigo_sap]);
    return res.rows[0] || null;
  },

  async findByPhone(telefono) {
    if (!telefono) return null;
    const res = await db.query('SELECT * FROM cliente WHERE telefono = $1', [telefono]);
    return res.rows[0] || null;
  },

  async create({ codigo_sap, nombre_propietario, telefono, correo, ciudad, clase_cliente, tipo_cliente, id_vendedor, es_cliente = false, solicita_contacto = false }) {
    try {
      const res = await db.query(
        `INSERT INTO cliente (codigo_sap, nombre_propietario, telefono, correo, ciudad, clase_cliente, tipo_cliente, id_vendedor, es_cliente, solicita_contacto)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          codigo_sap && codigo_sap.trim() !== '' ? codigo_sap.trim() : null,
          nombre_propietario,
          telefono,
          correo || null,
          ciudad || null,
          clase_cliente || null,
          tipo_cliente || null,
          id_vendedor ? parseInt(id_vendedor, 10) : null,
          es_cliente,
          solicita_contacto
        ]
      );
      return res.rows[0];
    } catch (err) {
      if (err.code === '23505' && (err.constraint === 'cliente_codigo_sap_key' || (err.message && err.message.includes('cliente_codigo_sap_key')))) {
        throw new Error(`El código SAP '${codigo_sap}' ya se encuentra registrado con otro cliente.`);
      }
      throw err;
    }
  },

  async update(id, { codigo_sap, nombre_propietario, telefono, correo, ciudad, clase_cliente, tipo_cliente, id_vendedor, es_cliente, solicita_contacto }) {
    const res = await db.query(
      `UPDATE cliente
       SET codigo_sap = COALESCE($1, codigo_sap),
           nombre_propietario = COALESCE($2, nombre_propietario),
           telefono = COALESCE($3, telefono),
           correo = COALESCE($4, correo),
           ciudad = COALESCE($5, ciudad),
           clase_cliente = COALESCE($6, clase_cliente),
           tipo_cliente = COALESCE($7, tipo_cliente),
           id_vendedor = COALESCE($8, id_vendedor),
           es_cliente = COALESCE($9, es_cliente),
           solicita_contacto = COALESCE($10, solicita_contacto),
           updated_at = now()
       WHERE id_cliente = $11
       RETURNING *`,
      [
        codigo_sap !== undefined ? (codigo_sap && codigo_sap.trim() !== '' ? codigo_sap.trim() : null) : undefined,
        nombre_propietario,
        telefono,
        correo,
        ciudad,
        clase_cliente,
        tipo_cliente,
        id_vendedor ? parseInt(id_vendedor, 10) : undefined,
        es_cliente,
        solicita_contacto,
        id
      ]
    );
    return res.rows[0];
  }
};

module.exports = clienteRepository;
