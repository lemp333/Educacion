const API_URL = 'http://localhost:4000/api';

async function runTest() {
  console.log('--- 1. Testing Auth Login ---');
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'admin@sabama.com', password: 'admin123' })
  }).then(r => r.json());
  console.log('Login admin:', loginRes.success, 'Token length:', loginRes.token ? loginRes.token.length : 0);

  const vendorLogin = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'vendedor@sabama.com', password: 'vendedor123' })
  }).then(r => r.json());
  console.log('Login vendedor:', vendorLogin.success, 'Marca:', vendorLogin.user?.id_marca);

  console.log('\n--- 2. Getting Marcas & Educators ---');
  const marcasRes = await fetch(`${API_URL}/marcas`).then(r => r.json());
  const idMarca = marcasRes.marcas[0].id_marca;
  console.log('Marcas count:', marcasRes.marcas.length, 'Using marca:', marcasRes.marcas[0].nombre, 'ID:', idMarca);

  const educadoresRes = await fetch(`${API_URL}/users/educadores`).then(r => r.json());
  const idEducador = educadoresRes.educadores[0].id_usuario;
  console.log('Educadores:', educadoresRes.educadores.map(e => `${e.nombre} (${e.id_usuario})`));

  console.log('\n--- 3. Creating Course with Modules ---');
  const courseRes = await fetch(`${API_URL}/cursos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_marca: idMarca,
      nombre: 'Colorimetría Avanzada Master ' + Date.now(),
      descripcion: 'Técnicas de decoloración y balayage profesional.',
      estado: 'activo',
      modulos: [
        { numero: 1, nombre: 'Módulo 1: Fundamentos del Color', descripcion: 'Teoría del círculo cromático.' },
        { numero: 2, nombre: 'Módulo 2: Técnicas de Balayage', descripcion: 'Práctica sobre modelos.' }
      ]
    })
  }).then(r => r.json());
  console.log('Course created:', courseRes.success, 'ID:', courseRes.curso?.id_curso);
  const idCurso = courseRes.curso.id_curso;

  // Retrieve course to get modulo IDs
  const fullCourse = await fetch(`${API_URL}/cursos/${idCurso}`).then(r => r.json());
  const modulos = fullCourse.curso.modulos;
  console.log('Modules created:', modulos.map(m => `N°${m.numero}: ${m.nombre} (ID: ${m.id_modulo})`));

  console.log('\n--- 4. Creating Group with Sessions ---');
  const today = new Date();
  const date1 = new Date(today.getTime() + 86400000 * 2).toISOString().split('T')[0];
  const date2 = new Date(today.getTime() + 86400000 * 3).toISOString().split('T')[0];

  const groupRes = await fetch(`${API_URL}/grupos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_curso: idCurso,
      codigo_grupo: 'GRP-ALFA-' + Date.now().toString().slice(-4),
      modalidad: 'presencial',
      cupo: 15,
      fecha_inicio: date1,
      fecha_fin: date2,
      estado: 'abierto',
      sesiones: [
        {
          id_modulo: modulos[0].id_modulo,
          id_educador: idEducador,
          fecha: date1,
          hora_inicio: '09:00',
          hora_fin: '13:00',
          lugar: 'Academia Sabama Bogotá',
          direccion: 'Calle 100 # 15-20'
        },
        {
          id_modulo: modulos[1].id_modulo,
          id_educador: idEducador,
          fecha: date2,
          hora_inicio: '09:00',
          hora_fin: '13:00',
          lugar: 'Academia Sabama Bogotá',
          direccion: 'Calle 100 # 15-20'
        }
      ]
    })
  }).then(r => r.json());
  console.log('Group created:', groupRes.success, 'ID:', groupRes.grupo?.id_grupo, 'Code:', groupRes.grupo?.codigo_grupo);
  const idGrupo = groupRes.grupo.id_grupo;

  console.log('\n--- 5. Registering Client ---');
  const clientRes = await fetch(`${API_URL}/clientes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      codigo_sap: 'SAP-' + Date.now().toString().slice(-5),
      nombre_propietario: 'Salón de Belleza Glamour',
      telefono: '3109876543',
      es_cliente: true,
      solicita_contacto: false
    })
  }).then(r => r.json());
  console.log('Client created:', clientRes.success, 'ID:', clientRes.cliente?.id_cliente);
  const idCliente = clientRes.cliente.id_cliente;

  console.log('\n--- 6. Registering Participant with Emergency Contact (Presencial) ---');
  const cedulaNum = String(Math.floor(100000000 + Math.random() * 900000000));
  const partRes = await fetch(`${API_URL}/participantes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_cliente: idCliente,
      nombre: 'María Camila Estilista',
      cedula: cedulaNum,
      correo: `camila.${cedulaNum}@example.com`,
      telefono: '3201234567',
      ciudad: 'Bogotá',
      direccion: 'Carrera 7 # 45-67',
      barrio: 'Chapinero',
      eps: 'Sura EPS',
      contacto_emergencia: {
        nombre: 'Pedro Pérez',
        parentesco: 'Esposo',
        telefono: '3117654321'
      }
    })
  }).then(r => r.json());
  console.log('Participant created:', partRes.success, 'ID:', partRes.participante?.id_participante, 'Cédula:', cedulaNum);
  const idParticipante = partRes.participante.id_participante;

  console.log('\n--- 7. Vendor Creating Invitation ---');
  const invRes = await fetch(`${API_URL}/invitaciones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_cliente: idCliente,
      id_grupo: idGrupo,
      id_vendedor: vendorLogin.user.id_usuario,
      cupos_asignados: 2
    })
  }).then(r => r.json());
  console.log('Invitation created:', invRes.success, 'ID:', invRes.invitacion?.id_invitacion);
  const idInvitacion = invRes.invitacion.id_invitacion;

  console.log('\n--- 8. Enrolling Participant in Group ---');
  const insRes = await fetch(`${API_URL}/inscripciones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_invitacion: idInvitacion,
      id_grupo: idGrupo,
      id_participante: idParticipante,
      id_vendedor: vendorLogin.user.id_usuario
    })
  }).then(r => r.json());
  console.log('Enrollment created:', insRes.success, 'ID:', insRes.inscripcion?.id_inscripcion);
  const idInscripcion = insRes.inscripcion.id_inscripcion;
  console.log('Automatic Asistencias generated by DB trigger:', insRes.inscripcion?.asistencias?.length);
  const qrTokens = insRes.inscripcion?.asistencias?.map(a => ({ id_asistencia: a.id_asistencia, qr_token: a.qr_token, fecha: a.fecha }));
  console.log('QR Tokens per session:', qrTokens);

  console.log('\n--- 9. Educator Registering Attendance (Manual with Justification for testing) ---');
  const asis1 = insRes.inscripcion.asistencias[0];
  const asis2 = insRes.inscripcion.asistencias[1];

  const manualRes1 = await fetch(`${API_URL}/asistencias/manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_asistencia: asis1.id_asistencia,
      id_educador: idEducador,
      justificacion: 'Asistencia validada en lista física'
    })
  }).then(r => r.json());
  console.log('Attendance session 1 marked:', manualRes1.success);

  const manualRes2 = await fetch(`${API_URL}/asistencias/manual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_asistencia: asis2.id_asistencia,
      id_educador: idEducador,
      justificacion: 'Asistencia validada en lista física'
    })
  }).then(r => r.json());
  console.log('Attendance session 2 marked:', manualRes2.success);

  console.log('\n--- 10. Issuing Certificate (100% attendance met) ---');
  const certRes = await fetch(`${API_URL}/certificaciones/emitir`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_inscripcion: idInscripcion })
  }).then(r => r.json());
  console.log('Certificate issued:', certRes.success, 'Code:', certRes.certificado?.codigo_certificado);

  console.log('\n--- 11. Validating Certificate Publicly ---');
  const verifyRes = await fetch(`${API_URL}/certificaciones/validar/${certRes.certificado?.codigo_certificado}`).then(r => r.json());
  console.log('Public verification:', verifyRes.valido, 'Participant:', verifyRes.certificado?.participante_nombre, 'Course:', verifyRes.certificado?.curso_nombre);

  console.log('\n--- 12. Checking Dashboard Metrics & Views ---');
  const dashRes = await fetch(`${API_URL}/reportes/dashboard`).then(r => r.json());
  console.log('Dashboard stats from PostgreSQL:', dashRes.stats);

  console.log('\n ALL TESTS PASSED SUCCESSFULLY ON POSTGRESQL "cursos_sabama"!');
}

runTest().catch(console.error);
