const visitaTecnicaRepository = require('../repositories/visitaTecnicaRepository');

const visitaTecnicaController = {
  async getSolicitudes(req, res) {
    try {
      const { id_comercial, id_educador, id_marca, estado, fecha } = req.query;
      const solicitudes = await visitaTecnicaRepository.findAll({ id_comercial, id_educador, id_marca, estado, fecha });
      return res.json({ success: true, solicitudes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getSolicitudById(req, res) {
    try {
      const solicitud = await visitaTecnicaRepository.findById(req.params.id);
      if (!solicitud) return res.status(404).json({ success: false, error: 'Solicitud no encontrada.' });
      return res.json({ success: true, solicitud });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createSolicitud(req, res) {
    try {
      const id_comercial = req.user ? req.user.id_usuario : req.body.id_comercial;
      const nueva = await visitaTecnicaRepository.create({
        ...req.body,
        id_comercial
      });
      return res.status(201).json({ success: true, solicitud: nueva, message: 'Solicitud de visita técnica registrada exitosamente y enviada para revisión.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async aprobarSolicitud(req, res) {
    try {
      const id_administrador = req.user ? req.user.id_usuario : req.body.id_administrador;
      const aprobada = await visitaTecnicaRepository.aprobar(req.params.id, {
        ...req.body,
        id_administrador
      });
      return res.json({ success: true, solicitud: aprobada, message: 'Solicitud aprobada e integrada al cronograma del educador.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async rechazarSolicitud(req, res) {
    try {
      const id_administrador = req.user ? req.user.id_usuario : req.body.id_administrador;
      const { motivo_rechazo } = req.body;
      const rechazada = await visitaTecnicaRepository.rechazar(req.params.id, {
        motivo_rechazo,
        id_administrador
      });
      return res.json({ success: true, solicitud: rechazada, message: 'Solicitud rechazada.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async checkDisponibilidad(req, res) {
    try {
      const { id_educador, fecha, hora_inicio, hora_fin } = req.query;
      const disp = await visitaTecnicaRepository.checkDisponibilidadEducador(id_educador, fecha, hora_inicio, hora_fin);
      return res.json({ success: true, ...disp });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = visitaTecnicaController;
