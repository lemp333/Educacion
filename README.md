# 💄 Sistema de Control de Asistencia — Cursos de Belleza Exclusivos

Plataforma profesional diseñada para el **Área de Educación** y **Fuerza de Ventas**, resolviendo el problema de registros tediosos, formularios manuales y listas descontroladas mediante **invitaciones únicas con confirmación de asistente y códigos QR de alta velocidad**.

---

## 🌟 Características Principales

1. **Área de Educación (Administrador):**
   - Creación y programación de cursos exclusivos (fecha, cupo máximo, sede/lugar).
   - **Escáner de Asistencia con Cámara:** El QR principal de la invitación registra a los participantes inscritos para la sesión seleccionada; puede usarse durante todo el curso.
   - **Detección Anti-Duplicados:** Alerta inmediata si un QR ya fue escaneado previamente.
   - **Reportes en Tiempo Real & CSV:** Descarga listas completas con código SAP, cliente titular, asistente y hora de ingreso.

2. **Ejecutivo de Ventas (Vendedor):**
   - Registro de clientes asociados a su **Código SAP** y **Zona Comercial**.
   - Generación de una invitación única por cliente y grupo, con un QR principal para toda la actividad.
   - Comparte el QR como imagen desde el celular o descárgalo en PNG; el enlace queda como alternativa.
   - Supervisión del estado: *Pendiente*, *Confirmado*, *Asistió*.

3. **Cliente Invitado (Sin necesidad de contraseña ni registros molestos):**
   - Recibe su enlace único e ingresa directamente desde el celular o PC.
   - Confirma su asistencia en 1 clic.
   - **Indica quién asistirá:** Él mismo (Titular) o una persona delegada (colaborador, estilista, etc.).
   - Conserva el mismo QR principal de invitación para registrar la asistencia de sus participantes en cada sesión del curso.

---

## 🛠️ Stack Tecnológico

- **Frontend & App Router:** Next.js 16 (React 19) + Tailwind CSS (Diseño responsive móvil/desktop PWA).
- **Backend & Base de Datos:** Supabase (PostgreSQL + RLS + Autenticación + Realtime).
- **Generación de QR:** `qrcode` (Renderizado instantáneo vectorial/canvas).
- **Escáner de QR:** `html5-qrcode` (Acceso nativo a cámara en navegador con fallback manual).
- **Notificaciones:** Integrable con Resend (Email) y Twilio API (WhatsApp).

---

## 🚀 Inicio Rápido Local (Sin necesidad de cuentas externas)

El proyecto cuenta con un **Modo Prototipo Local Activo**, lo que te permite probar todas las pantallas, flujos y escaneos de inmediato:

1. **Instalar dependencias (si no se han instalado):**
   ```bash
   npm install
   ```

2. **Iniciar el backend** en una terminal (requiere PostgreSQL activo y la base de datos configurada):
   ```bash
   npm run server
   ```

3. **Iniciar la aplicación Next.js** en otra terminal:
   ```bash
   npm run dev
   ```

4. **Abrir en tu navegador:**
   [http://localhost:3000](http://localhost:3000)

---

## 🔗 Rutas del Sistema para Probar

| Rol / Módulo | Ruta | Descripción |
|---|---|---|
| **Página Principal** | `/` | Portal de bienvenida y selector de roles |
| **Área de Educación** | `/admin` | Dashboard general con métricas en vivo |
| **Catálogo de Cursos** | `/admin/courses` | Cursos activos y creación de nuevas fechas |
| **Escáner de Puerta** | `/admin/scan` | Escáner QR por cámara y simulador de 1 clic |
| **Reportes CSV** | `/admin/reports` | Filtros por curso y exportación a Excel / CSV |
| **Ejecutivo de Ventas** | `/vendor` | Panel del vendedor con su código SAP y zona |
| **Mis Clientes** | `/vendor/clients` | Cartera de clientes y alta con código SAP |
| **Generar Invitación** | `/vendor/invitations/new` | Creación y envío del QR principal como imagen |
| **Vista del Cliente** | `/invite/demo-invitacion-123` | Experiencia del cliente: confirmar y ver QR |

---

## 🗄️ Conexión con Supabase en Producción

Cuando desees conectar tu base de datos real en la nube de Supabase:

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor** y pega el contenido del archivo:
   ```
   supabase/schema.sql
   ```
3. Copia tus credenciales en el archivo `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
   ```
4. ¡Listo! El sistema sincronizará automáticamente usuarios, cursos y escaneos en la nube.
