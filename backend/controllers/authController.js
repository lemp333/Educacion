const authService = require('../services/authService');
const usuarioRepository = require('../repositories/usuarioRepository');

const authController = {
  async login(req, res) {
    try {
      const { correo, password } = req.body;
      const result = await authService.login(correo, password);
      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async me(req, res) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'No autenticado.' });
      }
      return res.json({ success: true, user: req.user });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async register(req, res) {
    try {
      const newUser = await authService.createUser(req.body);
      return res.status(201).json({ success: true, user: newUser });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = authController;
