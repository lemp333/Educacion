const { Client } = require('pg');
require('dotenv').config();

async function runMigration() {
  const c = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'cursos_sabama',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1234',
  });

  await c.connect();
  console.log('Connected to PostgreSQL for migration...');

  try {
    await c.query('BEGIN');

    // 1. Corregir / asegurar rol 4 'coordinador'
    await c.query(`
      INSERT INTO rol (id_rol, nombre)
      VALUES (4, 'coordinador')
      ON CONFLICT (id_rol) DO UPDATE SET nombre = 'coordinador';
    `);
    console.log('Rol coordinador listo.');

    // 2. Modificar ck_usuario_marca para permitir coordinador y educador
    await c.query(`ALTER TABLE usuario DROP CONSTRAINT IF EXISTS ck_usuario_marca;`);
    await c.query(`
      ALTER TABLE usuario ADD CONSTRAINT ck_usuario_marca CHECK (
        (id_rol IN (2, 4) AND id_marca IS NOT NULL) OR
        (id_rol = 1 AND id_marca IS NULL) OR
        (id_rol = 3)
      );
    `);
    console.log('Constraint ck_usuario_marca actualizado.');

    // 3. Tabla REGIONAL
    await c.query(`
      CREATE TABLE IF NOT EXISTS regional (
        id_regional integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre varchar(80) NOT NULL UNIQUE,
        activa boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    // Insertar regionales iniciales
    await c.query(`
      INSERT INTO regional (nombre) VALUES
        ('Bogotá y Sabana'),
        ('Antioquia y Eje Cafetero'),
        ('Valle y Pacífico'),
        ('Costa Atlántica'),
        ('Santanderes y Boyacá')
      ON CONFLICT (nombre) DO NOTHING;
    `);

    // 4. Agregar id_regional a usuario y grupo
    await c.query(`
      ALTER TABLE usuario ADD COLUMN IF NOT EXISTS id_regional integer REFERENCES regional(id_regional);
      ALTER TABLE grupo ADD COLUMN IF NOT EXISTS id_regional integer REFERENCES regional(id_regional);
    `);

    // Asignar regional por defecto a usuarios existentes que no tengan
    const regDefault = await c.query('SELECT id_regional FROM regional LIMIT 1;');
    if (regDefault.rows[0]) {
      await c.query(`UPDATE usuario SET id_regional = $1 WHERE id_regional IS NULL;`, [regDefault.rows[0].id_regional]);
      await c.query(`UPDATE grupo SET id_regional = $1 WHERE id_regional IS NULL;`, [regDefault.rows[0].id_regional]);
    }

    // 5. Agregar tipo_actividad y genera_certificacion a CURSO
    await c.query(`
      ALTER TABLE curso ADD COLUMN IF NOT EXISTS tipo_actividad varchar(20) NOT NULL DEFAULT 'curso';
      ALTER TABLE curso DROP CONSTRAINT IF EXISTS ck_curso_tipo_actividad;
      ALTER TABLE curso ADD CONSTRAINT ck_curso_tipo_actividad CHECK (tipo_actividad IN ('curso', 'taller', 'demostrativo'));

      ALTER TABLE curso ADD COLUMN IF NOT EXISTS genera_certificacion boolean NOT NULL DEFAULT true;
    `);

    // 6. Agregar correo obligatorio / opcional a CLIENTE
    await c.query(`
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS correo varchar(150);
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS ciudad varchar(80);
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS clase_cliente varchar(50) DEFAULT 'Salón de Belleza';
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS tipo_cliente varchar(50) DEFAULT 'Directo';
    `);

    // 7. Tablas para ADMINISTRACIÓN Y TRANSFERENCIA DE CUPOS
    await c.query(`
      CREATE TABLE IF NOT EXISTS cupo_vendedor (
        id_cupo integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_grupo integer NOT NULL REFERENCES grupo(id_grupo) ON DELETE CASCADE,
        id_vendedor integer NOT NULL REFERENCES usuario(id_usuario),
        cupos_asignados smallint NOT NULL DEFAULT 0 CHECK (cupos_asignados >= 0),
        cupos_disponibles smallint NOT NULL DEFAULT 0 CHECK (cupos_disponibles >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(id_grupo, id_vendedor)
      );

      CREATE TABLE IF NOT EXISTS transferencia_cupo (
        id_transferencia integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_grupo integer NOT NULL REFERENCES grupo(id_grupo) ON DELETE CASCADE,
        id_vendedor_origen integer NOT NULL REFERENCES usuario(id_usuario),
        id_vendedor_destino integer NOT NULL REFERENCES usuario(id_usuario),
        cantidad smallint NOT NULL CHECK (cantidad > 0),
        motivo text,
        fecha timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS ix_transferencia_grupo ON transferencia_cupo(id_grupo);
      CREATE INDEX IF NOT EXISTS ix_transferencia_origen ON transferencia_cupo(id_vendedor_origen);
      CREATE INDEX IF NOT EXISTS ix_transferencia_destino ON transferencia_cupo(id_vendedor_destino);
    `);

    // 8. Tablas para LINEA DE PRODUCTOS & CATALOGOS DE VISITAS
    await c.query(`
      CREATE TABLE IF NOT EXISTS linea_producto (
        id_linea integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_marca integer NOT NULL REFERENCES marca(id_marca),
        nombre varchar(100) NOT NULL,
        descripcion text,
        activa boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(id_marca, nombre)
      );

      CREATE TABLE IF NOT EXISTS catalogo_actividad_visita (
        id_actividad integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre varchar(100) NOT NULL UNIQUE,
        activa boolean NOT NULL DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS catalogo_accion_tecnica (
        id_accion integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nombre varchar(100) NOT NULL UNIQUE,
        activa boolean NOT NULL DEFAULT true
      );
    `);

    // Insertar catálogos base
    await c.query(`
      INSERT INTO catalogo_actividad_visita (nombre) VALUES
        ('Visita Técnica Comercial'),
        ('Capacitación en Salón'),
        ('Lanzamiento de Nueva Línea'),
        ('Demostración de Producto'),
        ('Auditoría y Diagnóstico')
      ON CONFLICT (nombre) DO NOTHING;

      INSERT INTO catalogo_accion_tecnica (nombre) VALUES
        ('Diagnóstico Capilar Integral'),
        ('Aplicación y Formulación de Color'),
        ('Técnica de Decoloración y Balayage'),
        ('Tratamiento de Reestructuración Capilar'),
        ('Alisado y Disciplinante Progresivo'),
        ('Matización y Tonalización')
      ON CONFLICT (nombre) DO NOTHING;
    `);

    // Seed de líneas de producto para las marcas existentes
    const marcas = await c.query('SELECT id_marca, nombre FROM marca;');
    for (const m of marcas.rows) {
      if (m.nombre.toLowerCase().includes('alfaparf')) {
        await c.query(`
          INSERT INTO linea_producto (id_marca, nombre) VALUES
            ($1, 'Semi di Lino Diamond'),
            ($1, 'Semi di Lino Moisture'),
            ($1, 'Semi di Lino Reconstruction'),
            ($1, 'Evolution of the Color (EOC)'),
            ($1, 'Color Wear'),
            ($1, 'BB Bleach (Decolorantes)'),
            ($1, 'Lisse Design Keratin Therapy')
          ON CONFLICT (id_marca, nombre) DO NOTHING;
        `, [m.id_marca]);
      } else if (m.nombre.toLowerCase().includes('yellow')) {
        await c.query(`
          INSERT INTO linea_producto (id_marca, nombre) VALUES
            ($1, 'Yellow Color Permanente'),
            ($1, 'Yellow Bleach 9 Tonos'),
            ($1, 'Yellow Nutritive'),
            ($1, 'Yellow Repair'),
            ($1, 'Yellow Liss Progresivo')
          ON CONFLICT (id_marca, nombre) DO NOTHING;
        `, [m.id_marca]);
      } else if (m.nombre.toLowerCase().includes('salone')) {
        await c.query(`
          INSERT INTO linea_producto (id_marca, nombre) VALUES
            ($1, 'Il Salone Mythic'),
            ($1, 'Il Salone Glorious'),
            ($1, 'Il Salone Magnificent')
          ON CONFLICT (id_marca, nombre) DO NOTHING;
        `, [m.id_marca]);
      } else {
        await c.query(`
          INSERT INTO linea_producto (id_marca, nombre) VALUES
            ($1, 'Línea Profesional Base'),
            ($1, 'Línea de Mantenimiento')
          ON CONFLICT (id_marca, nombre) DO NOTHING;
        `, [m.id_marca]);
      }
    }

    // 9. Tabla de SOLICITUD DE VISITAS TÉCNICAS
    await c.query(`
      CREATE TABLE IF NOT EXISTS solicitud_visita_tecnica (
        id_solicitud integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_comercial integer NOT NULL REFERENCES usuario(id_usuario),
        id_marca integer NOT NULL REFERENCES marca(id_marca),
        id_educador integer NOT NULL REFERENCES usuario(id_usuario),
        fecha_visita date NOT NULL,
        hora_inicio time NOT NULL,
        hora_fin time NOT NULL,
        id_cliente integer NOT NULL REFERENCES cliente(id_cliente),
        direccion_cliente varchar(200) NOT NULL,
        actividad varchar(100) NOT NULL,
        accion_tecnica varchar(100) NOT NULL,
        observaciones text,
        estado varchar(15) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
        motivo_rechazo text,
        id_administrador_revisor integer REFERENCES usuario(id_usuario),
        fecha_revision timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (hora_fin > hora_inicio)
      );

      CREATE TABLE IF NOT EXISTS solicitud_visita_linea (
        id_solicitud integer NOT NULL REFERENCES solicitud_visita_tecnica(id_solicitud) ON DELETE CASCADE,
        id_linea integer NOT NULL REFERENCES linea_producto(id_linea) ON DELETE CASCADE,
        PRIMARY KEY (id_solicitud, id_linea)
      );
      CREATE INDEX IF NOT EXISTS ix_solicitud_educador ON solicitud_visita_tecnica(id_educador);
      CREATE INDEX IF NOT EXISTS ix_solicitud_comercial ON solicitud_visita_tecnica(id_comercial);
      CREATE INDEX IF NOT EXISTS ix_solicitud_fecha ON solicitud_visita_tecnica(fecha_visita);
    `);

    // 10. Tabla de INFORME DIARIO (con soporte para múltiples vendedores, líneas y 2 evidencias fotográficas)
    await c.query(`
      CREATE TABLE IF NOT EXISTS informe_diario (
        id_informe integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        tipo_origen varchar(20) NOT NULL CHECK (tipo_origen IN ('sesion', 'visita_tecnica')),
        id_sesion integer REFERENCES sesion(id_sesion) ON DELETE SET NULL,
        id_solicitud_visita integer REFERENCES solicitud_visita_tecnica(id_solicitud) ON DELETE SET NULL,
        id_marca integer NOT NULL REFERENCES marca(id_marca),
        fecha_actividad date NOT NULL,
        id_educador integer NOT NULL REFERENCES usuario(id_usuario),
        hora_inicio time NOT NULL,
        hora_fin time NOT NULL,
        id_cliente integer NOT NULL REFERENCES cliente(id_cliente),
        ciudad varchar(80),
        clase_cliente varchar(50),
        tipo_cliente varchar(50),
        tipo_actividad varchar(50) NOT NULL,
        lugar_accion varchar(150),
        accion_tecnica varchar(150),
        id_curso integer REFERENCES curso(id_curso),
        numero_asistentes integer NOT NULL DEFAULT 0,
        numero_modelos integer NOT NULL DEFAULT 0,
        tintes_detalle text,
        ampolletas_detalle text,
        decolorante_gramos numeric(10,2) DEFAULT 0,
        observaciones text,
        evidencia_foto_1 text,
        evidencia_foto_2 text,
        estado varchar(15) NOT NULL DEFAULT 'guardado',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS informe_diario_vendedor (
        id_informe integer NOT NULL REFERENCES informe_diario(id_informe) ON DELETE CASCADE,
        id_vendedor integer NOT NULL REFERENCES usuario(id_usuario),
        PRIMARY KEY (id_informe, id_vendedor)
      );

      CREATE TABLE IF NOT EXISTS informe_diario_linea (
        id_informe integer NOT NULL REFERENCES informe_diario(id_informe) ON DELETE CASCADE,
        id_linea integer NOT NULL REFERENCES linea_producto(id_linea) ON DELETE CASCADE,
        PRIMARY KEY (id_informe, id_linea)
      );
      CREATE INDEX IF NOT EXISTS ix_informe_educador ON informe_diario(id_educador);
      CREATE INDEX IF NOT EXISTS ix_informe_fecha ON informe_diario(fecha_actividad);
      CREATE INDEX IF NOT EXISTS ix_informe_sesion ON informe_diario(id_sesion);
      CREATE INDEX IF NOT EXISTS ix_informe_visita ON informe_diario(id_solicitud_visita);
    `);

    // 11. Trigger para updated_at en las nuevas tablas
    await c.query(`
      CREATE OR REPLACE TRIGGER trg_solicitud_visita_updated
      BEFORE UPDATE ON solicitud_visita_tecnica
      FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

      CREATE OR REPLACE TRIGGER trg_informe_diario_updated
      BEFORE UPDATE ON informe_diario
      FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

      CREATE OR REPLACE TRIGGER trg_cupo_vendedor_updated
      BEFORE UPDATE ON cupo_vendedor
      FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
    `);

    // 12. Crear usuario Coordinador de demostración si no existe
    const idMarcaAlfaparf = marcas.rows.find(m => m.nombre.toLowerCase().includes('alfaparf'))?.id_marca || marcas.rows[0].id_marca;
    const bcrypt = require('bcryptjs');
    const hashCoord = await bcrypt.hash('coordinador123', 10);

    await c.query(`
      INSERT INTO usuario (id_rol, id_marca, nombre, correo, password_hash, activo, id_regional)
      VALUES (4, $1, 'Valentina Coordinadora', 'coordinador@sabama.com', $2, true, $3)
      ON CONFLICT DO NOTHING;
    `, [idMarcaAlfaparf, hashCoord, regDefault.rows[0]?.id_regional || null]);
    console.log('Usuario coordinador@sabama.com listo.');

    await c.query('COMMIT');
    console.log('¡MIGRACIÓN COMPLETADA EXITOSAMENTE!');
  } catch (err) {
    await c.query('ROLLBACK');
    console.error('Error durante la migración:', err);
    throw err;
  } finally {
    await c.end();
  }
}

runMigration().catch(console.error);
