const clienteRepository = require('../repositories/clienteRepository');
const participanteRepository = require('../repositories/participanteRepository');
const invitacionRepository = require('../repositories/invitacionRepository');
const inscripcionRepository = require('../repositories/inscripcionRepository');
const grupoRepository = require('../repositories/grupoRepository');

const enrollmentService = {
  // CLIENTES
  async getClientes(filter) {
    return clienteRepository.findAll(filter);
  },

  async getClienteById(id) {
    const cliente = await clienteRepository.findById(id);
    if (!cliente) throw new Error('Cliente no encontrado.');
    return cliente;
  },

  async findClienteBySap(sap) {
    return clienteRepository.findBySap(sap);
  },

  async createCliente(data) {
    if (!data.nombre_propietario) {
      throw new Error('El nombre del propietario o salón es obligatorio.');
    }
    return clienteRepository.create(data);
  },

  async updateCliente(id, data) {
    return clienteRepository.update(id, data);
  },

  // PARTICIPANTES
  async getParticipantes(filter) {
    return participanteRepository.findAll(filter);
  },

  async getParticipanteById(id) {
    const part = await participanteRepository.findById(id);
    if (!part) throw new Error('Participante no encontrado.');
    return part;
  },

  async findParticipanteByCedula(cedula) {
    return participanteRepository.findByCedula(cedula);
  },

  async createParticipante(data) {
    if (!data.id_cliente || !data.nombre || !data.cedula || !data.correo || !data.telefono) {
      throw new Error('Cliente, nombre, cédula, correo y teléfono son obligatorios.');
    }
    const cleanCedula = String(data.cedula).replace(/\D/g, '');
    if (!cleanCedula) {
      throw new Error('La cédula debe contener únicamente números.');
    }

    const existing = await participanteRepository.findByCedula(cleanCedula);
    if (existing) {
      throw new Error(`El participante con cédula ${cleanCedula} ya se encuentra registrado a nombre de ${existing.cliente_nombre}.`);
    }

    return participanteRepository.create({ ...data, cedula: cleanCedula });
  },

  async updateParticipante(id, data) {
    return participanteRepository.update(id, data);
  },

  // INVITACIONES
  async getInvitaciones(filter) {
    return invitacionRepository.findAll(filter);
  },

  async getInvitacionById(id) {
    const inv = await invitacionRepository.findById(id);
    if (!inv) throw new Error('Invitación no encontrada.');
    return inv;
  },

  async getInvitacionByToken(token) {
    return invitacionRepository.findByToken(token);
  },

  async createInvitacion({ id_cliente, id_grupo, id_vendedor, cupos_asignados = 1, fecha_vencimiento = null, token = null }) {
    if (!id_cliente || !id_grupo || !id_vendedor) {
      throw new Error('Cliente, grupo y vendedor son obligatorios.');
    }
    if (parseInt(cupos_asignados, 10) <= 0) {
      throw new Error('Debe asignar al menos 1 cupo.');
    }

    // Verify group available slots
    const grupo = await grupoRepository.findById(id_grupo);
    if (!grupo) throw new Error('Grupo no encontrado.');
    if (grupo.estado !== 'abierto') {
      throw new Error(`El grupo ${grupo.codigo_grupo} no está abierto.`);
    }
    if (grupo.cupos_disponibles < cupos_asignados) {
      throw new Error(`El grupo solo dispone de ${grupo.cupos_disponibles} cupos.`);
    }

    return invitacionRepository.create({
      id_cliente,
      id_grupo,
      id_vendedor,
      cupos_asignados,
      fecha_vencimiento,
      token
    });
  },

  async updateInvitacionEstado(id, estado) {
    return invitacionRepository.updateEstado(id, estado);
  },

  // INSCRIPCIONES
  async getInscripciones(filter) {
    return inscripcionRepository.findAll(filter);
  },

  async getInscripcionById(id) {
    const ins = await inscripcionRepository.findById(id);
    if (!ins) throw new Error('Inscripción no encontrada.');
    return ins;
  },

  async enrollParticipant({ id_invitacion = null, id_grupo, id_participante, id_vendedor }) {
    if (!id_grupo || !id_participante || !id_vendedor) {
      throw new Error('Grupo, participante y vendedor son obligatorios.');
    }

    // Handled by PostgreSQL trigger trg_inscripcion_validar:
    // - Check group is open
    // - Check group capacity
    // - Check vendor belongs to course brand
    // - Check EPS and emergency contact if presencial
    // - Check invitation validity and quotas if id_invitacion provided
    return inscripcionRepository.create({
      id_invitacion,
      id_grupo,
      id_participante,
      id_vendedor
    });
  },

  async cancelEnrollment(id) {
    return inscripcionRepository.cancelar(id);
  }
};

module.exports = enrollmentService;
