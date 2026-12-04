const marcaRepository = require('../repositories/marcaRepository');
const cursoRepository = require('../repositories/cursoRepository');
const grupoRepository = require('../repositories/grupoRepository');
const sesionRepository = require('../repositories/sesionRepository');
const usuarioRepository = require('../repositories/usuarioRepository');

const academicService = {
  // MARCAS
  async getMarcas(onlyActive = false) {
    return marcaRepository.findAll({ onlyActive });
  },

  async createMarca(data) {
    if (!data.nombre || data.nombre.trim() === '') {
      throw new Error('El nombre de la marca es obligatorio.');
    }
    return marcaRepository.create(data);
  },

  async updateMarca(id, data) {
    return marcaRepository.update(id, data);
  },

  // CURSOS & MÓDULOS
  async getCursos(filter) {
    return cursoRepository.findAll(filter);
  },

  async getCursoById(id) {
    const curso = await cursoRepository.findById(id);
    if (!curso) throw new Error('Curso no encontrado.');
    return curso;
  },

  async createCurso({ id_marca, nombre, descripcion, estado = 'activo', modulos = [] }) {
    if (!id_marca || !nombre) {
      throw new Error('La marca y el nombre del curso son obligatorios.');
    }
    return cursoRepository.create({ id_marca, nombre, descripcion, estado, modulos });
  },

  async updateCurso(id, data) {
    return cursoRepository.update(id, data);
  },

  async addModulo(id_curso, data) {
    if (!data.numero || !data.nombre) {
      throw new Error('El número y nombre del módulo son obligatorios.');
    }
    return cursoRepository.addModulo(id_curso, data);
  },

  // GRUPOS
  async getGrupos(filter) {
    return grupoRepository.findAll(filter);
  },

  async getGrupoById(id) {
    const grupo = await grupoRepository.findById(id);
    if (!grupo) throw new Error('Grupo no encontrado.');
    return grupo;
  },

  async getCursosDisponibles(id_marca) {
    return grupoRepository.getCursosDisponibles(id_marca);
  },

  async getAvanceGrupo(id_grupo) {
    return grupoRepository.getAvanceGrupo(id_grupo);
  },

  async getAvanceParticipantes(id_grupo) {
    return grupoRepository.getAvanceParticipantes(id_grupo);
  },

  async createGrupo(data) {
    const id_curso = data.id_curso;
    const codigo_grupo = (data.codigo_grupo || data.codigo || '').trim().toUpperCase();
    const cupo = parseInt(data.cupo || data.cupo_maximo, 10);
    const fecha_inicio = data.fecha_inicio;
    const fecha_fin = data.fecha_fin || data.fecha_inicio;

    if (!id_curso || !codigo_grupo || !fecha_inicio || isNaN(cupo)) {
      throw new Error('Curso, código de grupo, fecha de inicio y cupo son obligatorios.');
    }
    if (new Date(fecha_fin) < new Date(fecha_inicio)) {
      throw new Error('La fecha de fin no puede ser anterior a la fecha de inicio.');
    }
    return grupoRepository.create({
      ...data,
      id_curso,
      codigo_grupo,
      cupo,
      fecha_inicio,
      fecha_fin
    });
  },

  async updateGrupo(id, data) {
    return grupoRepository.update(id, data);
  },

  // SESIONES
  async getSesionesPorGrupo(id_grupo) {
    return sesionRepository.findByGrupo(id_grupo);
  },

  async getSesionById(id) {
    const sesion = await sesionRepository.findById(id);
    if (!sesion) throw new Error('Sesión no encontrada.');
    return sesion;
  },

  async getSesionesEducador(id_educador, filter) {
    return sesionRepository.findByEducador(id_educador, filter);
  },

  async scheduleSession(data) {
    if (!data.id_grupo || !data.id_curso || !data.id_modulo || !data.id_educador || !data.fecha || !data.hora_inicio || !data.hora_fin || !data.lugar) {
      throw new Error('Grupo, curso, módulo, educador, fecha, horarios y lugar son obligatorios.');
    }
    if (data.hora_fin <= data.hora_inicio) {
      throw new Error('La hora de fin debe ser posterior a la hora de inicio.');
    }

    // Check educator conflict if any (DB trigger and GiST constraint also enforce this)
    return sesionRepository.create(data);
  },

  async updateSession(id, data) {
    return sesionRepository.update(id, data);
  },

  async closeSession(id_sesion) {
    return sesionRepository.cerrarSesion(id_sesion);
  }
};

module.exports = academicService;
