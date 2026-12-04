const QRCode = require('qrcode');
const enrollmentService = require('../services/enrollmentService');

const invitacionController = {
  async getInvitaciones(req, res) {
    try {
      const { id_grupo, id_cliente, estado } = req.query;
      // If user is vendedor, filter by their id_vendedor
      const id_vendedor = req.user && req.user.rol_nombre === 'vendedor' ? req.user.id_usuario : req.query.id_vendedor;
      const invitaciones = await enrollmentService.getInvitaciones({ id_vendedor, id_grupo, id_cliente, estado });
      return res.json({ success: true, invitaciones });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getInvitacionById(req, res) {
    try {
      const inv = await enrollmentService.getInvitacionById(req.params.id);
      return res.json({ success: true, invitacion: inv });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async getByToken(req, res) {
    try {
      const inv = await enrollmentService.getInvitacionByToken(req.params.token);
      if (!inv) {
        return res.status(404).json({ success: false, error: 'Invitación no encontrada.' });
      }
      return res.json({ success: true, invitacion: inv });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getQrImageByToken(req, res) {
    try {
      const inv = await enrollmentService.getInvitacionByToken(req.params.token);
      if (!inv) {
        return res.status(404).json({ success: false, error: 'Invitación no encontrada.' });
      }
      const origin = req.query.origin || `${req.protocol}://${req.get('host').replace(':4000', ':3000')}`;
      const inviteUrl = `${origin}/invite/${inv.token}`;
      const pngBuffer = await QRCode.toBuffer(inviteUrl, {
        width: 420,
        margin: 3,
        color: { dark: '#18181b', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `inline; filename="invitacion-${inv.codigo_grupo || inv.token}.png"`);
      return res.send(pngBuffer);
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createInvitacion(req, res) {
    try {
      const id_vendedor = req.user ? req.user.id_usuario : req.body.id_vendedor;
      const nueva = await enrollmentService.createInvitacion({ ...req.body, id_vendedor });
      return res.status(201).json({ success: true, invitacion: nueva });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateEstado(req, res) {
    try {
      const { estado } = req.body;
      const updated = await enrollmentService.updateInvitacionEstado(req.params.id, estado);
      return res.json({ success: true, invitacion: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = invitacionController;
