const informeDiarioRepository = require('../repositories/informeDiarioRepository');

const informeDiarioController = {
  async getInformes(req, res) {
    try {
      const { id_educador, id_marca, fecha } = req.query;
      const informes = await informeDiarioRepository.findAll({ id_educador, id_marca, fecha });
      return res.json({ success: true, informes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getInformeById(req, res) {
    try {
      const informe = await informeDiarioRepository.findById(req.params.id);
      if (!informe) return res.status(404).json({ success: false, error: 'Informe no encontrado.' });
      return res.json({ success: true, informe });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createInforme(req, res) {
    try {
      const id_educador = req.user ? req.user.id_usuario : req.body.id_educador;
      const nuevo = await informeDiarioRepository.create({
        ...req.body,
        id_educador
      });
      return res.status(201).json({
        success: true,
        informe: nuevo,
        message: 'Informe diario guardado con éxito. Recuerda que no puede ser modificado directamente.'
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateAdmin(req, res) {
    try {
      // Only admin can modify
      const updated = await informeDiarioRepository.updateAdmin(req.params.id, req.body);
      return res.json({ success: true, informe: updated, message: 'Informe actualizado por administración.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = informeDiarioController;
