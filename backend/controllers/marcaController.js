const academicService = require('../services/academicService');

const marcaController = {
  async getMarcas(req, res) {
    try {
      const onlyActive = req.query.activa === 'true';
      const marcas = await academicService.getMarcas(onlyActive);
      return res.json({ success: true, marcas });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createMarca(req, res) {
    try {
      const nueva = await academicService.createMarca(req.body);
      return res.status(201).json({ success: true, marca: nueva });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateMarca(req, res) {
    try {
      const updated = await academicService.updateMarca(req.params.id, req.body);
      return res.json({ success: true, marca: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = marcaController;
