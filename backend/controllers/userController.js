const usuarioRepository = require('../repositories/usuarioRepository');
const authService = require('../services/authService');

const userController = {
  async getUsers(req, res) {
    try {
      const { role, active, marcaId } = req.query;
      const users = await usuarioRepository.findAll({ role, active, marcaId });
      return res.json({ success: true, users });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getUserById(req, res) {
    try {
      const user = await usuarioRepository.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuario no encontrado.' });
      }
      return res.json({ success: true, user });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createUser(req, res) {
    try {
      const newUser = await authService.createUser(req.body);
      return res.status(201).json({ success: true, user: newUser });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateUser(req, res) {
    try {
      const updated = await usuarioRepository.update(req.params.id, req.body);
      return res.json({ success: true, user: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async toggleActive(req, res) {
    try {
      const { activo } = req.body;
      const updated = await usuarioRepository.toggleActive(req.params.id, activo);
      return res.json({ success: true, user: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async getEducadores(req, res) {
    try {
      const educadores = await usuarioRepository.findAll({ role: 'educador', active: true });
      return res.json({ success: true, educadores, users: educadores });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getVendedores(req, res) {
    try {
      const { marcaId } = req.query;
      const vendedores = await usuarioRepository.findAll({ role: 'vendedor', active: true, marcaId });
      return res.json({ success: true, vendedores, users: vendedores });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = userController;
