const jwt = require('jsonwebtoken');
const usuarioRepository = require('../repositories/usuarioRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'sabama_super_secret_jwt_key_2026';

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'No se proporcionó token de autenticación.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await usuarioRepository.findById(decoded.id_usuario);
    if (!user || !user.activo) {
      return res.status(401).json({ success: false, error: 'Usuario no encontrado o inactivo.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Token inválido o expirado.', details: err.message });
  }
}

function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      usuarioRepository.findById(decoded.id_usuario).then(user => {
        if (user && user.activo) {
          req.user = user;
        }
        next();
      }).catch(() => next());
    } else {
      next();
    }
  } catch (e) {
    next();
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'No autenticado.' });
    }

    const userRole = req.user.rol_nombre; // 'administrador', 'vendedor', 'educador'
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: `Acceso denegado. Se requiere uno de los roles: [${allowedRoles.join(', ')}]. Tu rol es '${userRole}'.`
      });
    }

    next();
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  authorizeRoles,
  JWT_SECRET
};
