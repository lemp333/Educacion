const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioRepository = require('../repositories/usuarioRepository');
const { JWT_SECRET } = require('../middlewares/authMiddleware');

const authService = {
  async login(correo, password) {
    if (!correo || !password) {
      throw new Error('Correo y contraseña son requeridos.');
    }

    const user = await usuarioRepository.findByEmail(correo);
    if (!user) {
      throw new Error('Credenciales inválidas.');
    }

    if (!user.activo) {
      throw new Error('El usuario está inactivo. Contacte al administrador.');
    }

    // Verify password with bcrypt, or fallback to plain if stored directly
    let isMatch = false;
    if (user.password_hash.startsWith('$2a$') || user.password_hash.startsWith('$2b$')) {
      isMatch = await bcrypt.compare(password, user.password_hash);
    } else {
      isMatch = user.password_hash === password;
    }

    if (!isMatch) {
      throw new Error('Credenciales inválidas.');
    }

    const token = jwt.sign(
      {
        id_usuario: user.id_usuario,
        id_rol: user.id_rol,
        rol_nombre: user.rol_nombre,
        id_marca: user.id_marca,
        correo: user.correo,
        nombre: user.nombre
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id_usuario: user.id_usuario,
        id_rol: user.id_rol,
        rol_nombre: user.rol_nombre,
        id_marca: user.id_marca,
        marca_nombre: user.marca_nombre,
        nombre: user.nombre,
        correo: user.correo
      }
    };
  },

  async createUser({ id_rol, id_marca, nombre, correo, password, activo = true }) {
    if (!nombre || !correo || !password || !id_rol) {
      throw new Error('Nombre, correo, contraseña y rol son obligatorios.');
    }

    const existing = await usuarioRepository.findByEmail(correo);
    if (existing) {
      throw new Error(`Ya existe un usuario registrado con el correo ${correo}.`);
    }

    const password_hash = await bcrypt.hash(password, 10);
    return usuarioRepository.create({
      id_rol,
      id_marca,
      nombre,
      correo,
      password_hash,
      activo
    });
  }
};

module.exports = authService;
