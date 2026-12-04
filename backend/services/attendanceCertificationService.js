const asistenciaRepository = require('../repositories/asistenciaRepository');
const certificacionRepository = require('../repositories/certificacionRepository');
const envioRepository = require('../repositories/envioRepository');

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function getInvitationToken(qrValue) {
  try {
    const url = new URL(qrValue);
    const match = url.pathname.match(/^\/invite\/([^/]+)\/?$/);
    if (match) return decodeURIComponent(match[1]);
  } catch {
    // The QR may contain the raw invitation token instead of a URL.
  }
  return qrValue.trim();
}

const attendanceCertificationService = {
  // ASISTENCIA
  async getAsistenciasPorSesion(id_sesion) {
    return asistenciaRepository.findBySesion(id_sesion);
  },

  async getAsistenciaByQr(qr_token) {
    const asis = await asistenciaRepository.findByQrToken(qr_token);
    if (!asis) throw new Error('Código QR no encontrado en el sistema.');
    return asis;
  },

  async registrarAsistenciaQr(qr_token, id_educador, id_sesion) {
    if (!qr_token) throw new Error('El token QR es obligatorio.');
    if (!id_educador) throw new Error('El identificador del educador es obligatorio.');

    const educatorId = Number(id_educador);
    const sessionId = Number(id_sesion);
    if (!Number.isInteger(educatorId) || educatorId <= 0) {
      throw new Error('El identificador del técnico no es válido.');
    }
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new Error('Selecciona una sesión válida antes de escanear.');
    }

    if (UUID_PATTERN.test(qr_token.trim())) {
      return asistenciaRepository.registrarPorQr(qr_token.trim(), educatorId, sessionId);
    }

    const invitationToken = getInvitationToken(qr_token);
    if (!invitationToken) throw new Error('El QR no contiene una invitación válida.');
    return asistenciaRepository.registrarPorInvitacion(invitationToken, sessionId, educatorId);
  },

  async registrarAsistenciaManual(id_asistencia, id_educador, justificacion) {
    if (!id_asistencia) throw new Error('El ID de asistencia es obligatorio.');
    if (!id_educador) throw new Error('El educador es obligatorio.');
    if (!justificacion || justificacion.trim() === '') {
      throw new Error('La justificación es obligatoria para el registro manual de asistencia.');
    }

    return asistenciaRepository.registrarManual(id_asistencia, id_educador, justificacion.trim());
  },

  // CERTIFICACIÓN
  async getCertificaciones(filter) {
    return certificacionRepository.findAll(filter);
  },

  async getCertificadoById(id) {
    const cert = await certificacionRepository.findById(id);
    if (!cert) throw new Error('Certificado no encontrado.');
    return cert;
  },

  async verifyCertificadoByCodigo(codigo) {
    if (!codigo) throw new Error('El código del certificado es obligatorio.');
    const cert = await certificacionRepository.findByCodigo(codigo);
    if (!cert) throw new Error('Certificado no encontrado o inválido.');
    return cert;
  },

  async emitirCertificado(id_inscripcion) {
    if (!id_inscripcion) throw new Error('El ID de inscripción es obligatorio.');

    // Check if already emitted
    const existing = await certificacionRepository.findByInscripcion(id_inscripcion);
    if (existing) {
      return certificacionRepository.findById(existing.id_certificacion);
    }

    // Attempt emission (DB trigger fn_validar_certificacion will validate 100% attendance)
    return certificacionRepository.emitir(id_inscripcion);
  },

  async anularCertificado(id) {
    return certificacionRepository.anular(id);
  },

  // ENVÍOS
  async getEnvios(filter) {
    return envioRepository.findAll(filter);
  },

  async registrarEnvio({ tipo, canal, id_invitacion, id_asistencia, id_certificacion, destinatario, id_usuario }) {
    if (!tipo || !canal) {
      throw new Error('El tipo y el canal de envío son obligatorios.');
    }
    return envioRepository.create({
      tipo,
      canal,
      id_invitacion,
      id_asistencia,
      id_certificacion,
      destinatario,
      id_usuario
    });
  }
};

module.exports = attendanceCertificationService;
