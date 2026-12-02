# 📜 Historial Maestro y Bitácora de Ingeniería — CodeKids

Este documento registra de forma cronológica, estructurada y exhaustiva **todo lo que se ha hecho y construido en el proyecto CodeKids** desde su concepción inicial hasta su estado actual de producción, incluyendo cada evolución arquitectónica, funcional, pedagógica, de seguridad y las depuraciones de elementos obsoletos.

> 📚 **Entorno de Documentación Técnica:** Para consultar la especificación detallada de cada subsistema vigente, visita [`docs/README.md`](./docs/README.md).

---

## 🧭 Resumen Ejecutivo del Proyecto

**CodeKids** evolucionó desde un prototipo gamificado monolítico con páginas HTML sueltas hasta convertirse en una **plataforma educativa cliente/servidor en 3 capas** lista para producción en **Vercel y entornos locales**, respaldada por:
- **Frontend modular React 19 + Vite** con navegación multi-vista libre de duplicaciones, accesibilidad completa y soporte móvil táctil unificado.
- **Laboratorios interactivos multilenguaje:** Google Blockly 3x3, transición guiada a Python, Python Avanzado, Ciudadela HTML5 y Neo-Tokio JavaScript.
- **Pedagogía STEAM estructurada:** módulos interactivos de micro-aprendizaje, glosario contextual y evaluación diagnóstica.
- **Tutor con Inteligencia Artificial real ("PIPO"):** arquitectura híbrida con **Google Gemini** en la nube, **Ollama** en local y heurísticas deterministas offline para *coaching* post-ejercicio, rutas adaptativas y asesoría docente grupal.
- **Persistencia PostgreSQL 16+ (Supabase) en 3FN (14 tablas):** roles de mínimo privilegio, políticas Row Level Security (RLS), triggers PL/pgSQL, seguridad criptográfica Argon2id + PBKDF2, CRUD RESTful completo y visor SQL en vivo con 4 informes analíticos.

---

## ⏳ Línea de Tiempo Completa: Todo lo que se Hizo por Etapas

```mermaid
flowchart TD
    E1["Etapa 1 · Fundación Gamificada, Auth Security-by-Design y Supabase"] --> E2["Etapa 2 · Sistema Visual, Mobile-First, Expansión HTML/JS/Python y Landing"]
    E2 --> E3["Etapa 3 · Consola Docente, Modelo 3FN (14 Tablas), RLS, CRUD e Informes SQL"]
    E3 --> E4["Etapa 4 · Aislamiento por Usuario y Gran Refactorización Modular en 3 Capas"]
    E4 --> E5["Etapa 5 · Navegación Multi-Vista, Micro-Aprendizaje STEAM y Unificación de Navbar"]
    E5 --> E6["Etapa 6 · Serverless en Vercel y Tutor PIPO con IA Real (Gemini + Ollama)"]
    E6 --> E7["Etapa 7 · Blockly Táctil en Móvil y Barra Inferior Única para Todos los Roles"]
    E7 --> E8["Etapa 8 · Auditoría Final de Obsolescencia y Entorno Documental (docs/)"]
```

---

### Etapa 1 — Fundación Gamificada, Seguridad Base e Integración con Supabase
*Commits de referencia: `1a4a8c6` → `885c006`*

1. **Núcleo gamificado inicial:**
   - Creación de los primeros tres mundos curriculares (*El Bosque de las Secuencias*, *La Isla de los Bucles*, *La Cueva de las Decisiones*), el catálogo de 12 retos base en `src/blocklyChallenges.js`, el simulador visual `BlocklyMission` y el primer laboratorio `PythonMission`.
   - Implementación del sistema de puntos XP, niveles, monedas, racha diaria y tienda de avatares.
2. **Microservicio de autenticación endurecida (`server/auth/`):**
   - Implementación *Security by Design* con hashing **Argon2id**, diccionario local de 100,000 contraseñas filtradas (`breached-top100k.txt`), tokens JWT + Refresh rotativos con detección de robo de familia, protección CSRF, *Rate Limiting* con bloqueo progresivo, recuperación de clave de un solo uso, 2FA/TOTP cifrado con AES-256-GCM y suite de 8 pruebas de seguridad (`auth.security.test.js`).
3. **Integración con Supabase y cuentas académicas:**
   - Conexión con Supabase, sanitización automática de URLs y llaves para prevenir errores de ruta en despliegue, registro directo de cuentas nuevas, login formal con perfiles de estudiante y docente, y primer motor de rutas adaptativas.
   - Incorporación de la identidad gráfica oficial (`logo_horizontal.jpg`, `logo_vertical.jpg` e ilustraciones 3D de mundos en `public/images/`).

---

### Etapa 2 — Estabilización Visual, Paquete de Expansión Multilenguaje y Landing Pública
*Commits de referencia: `d218c48` → `1f7bd75`*

1. **Sistema visual y adaptabilidad Mobile-First:**
   - Iteración de temas visuales (exploración estilo claro/editorial y consolidación del tema oscuro espacial con soporte dual claro/oscuro) y primera optimización responsiva para celulares y tabletas.
2. **Paquete de Expansión Multilenguaje (`CodeWorldLab.jsx` + `expansionCatalog.js`):**
   - Creación de `supabase_expansion_payload.json` y el motor `CodeWorldLab` para llevar a los estudiantes más allá de los bloques hacia **Python Avanzado**, **Ciudadela HTML5** (maquetación semántica con vista previa holográfica) y **Neo-Tokio JavaScript**.
3. **Página de Presentación Institucional (`PresentationLanding.jsx`):**
   - Diseño e integración de una *landing page* previa al inicio de sesión con misión educativa, objetivos STEAM, vista previa de mundos y flujo claro de ingreso/registro.

---

### Etapa 3 — Gestión Docente Real, Modelo Relacional 3FN (14 Tablas), RLS e Informes SQL
*Commits de referencia: `00f1886` → `4bc9edf` y `e1a5365`*

1. **Gestión académica docente en base de datos:**
   - Creación dinámica de cursos escolares, directorio real de estudiantes registrados en BD con matrícula/desvinculación y asignación de retos multilenguaje.
2. **Normalización estricta en Tercera Forma Normal (`sql/`):**
   - Consolidación del esquema oficial de **14 tablas normalizadas** (`sql/01_schema_13_tables.sql`) con claves foráneas, restricciones `CHECK`, índices y el trigger PL/pgSQL `fn_sync_entrega_puntuacion` para sincronizar puntajes `0–100` con notas académicas `0.00–5.00`.
   - Definición de roles PostgreSQL (`rol_estudiante`, `rol_docente`, `rol_admin`), revocación de lectura sobre columnas sensibles (`contrasena_hash`), vista pública segura y políticas **Row Level Security (RLS)** en las 14 tablas (`sql/02_roles_and_rls.sql`).
   - Creación de datos semilla (`sql/03_seed_data.sql`), consultas analíticas complejas con `GROUP BY` y `HAVING AVG < 3.0` (`sql/04_analytical_queries.sql`) y respaldo lógico (`sql/backup.sql` + `sql/05_backup_command.sh`).
   - Incorporación de los diagramas formales del modelo relacional (`modelo_relacional.svg` / `modelo_relacional.pdf`) y la memoria descriptiva del proyecto (`descripcion_proyecto.docx`).
3. **Capa de servicios 3FN, CRUD RESTful y seguridad PBKDF2:**
   - Construcción de `src/services/` (`db.client.js`, `users.service.js`, `gamification.service.js`, `classroom.service.js`, `reports.service.js`, `password.util.js`), controlador REST `/api/v1/*` (`server/api/routes.js`), validación estricta de saldo antes de compras en tienda, hashing PBKDF2-HMAC-SHA256 y suite de pruebas `crud_and_reports.test.js`.
   - **Primera gran limpieza de obsolescencia:** eliminación de 25+ archivos HTML/CSS/JS estáticos heredados de maquetas iniciales (`demo.html`, `nivel1-principiante.html`, `nivel2-intermedio.html`, `nivel3-avanzado.html`, `recusos.html`, carpeta `css/`, carpeta `js/`) y scripts SQL duplicados en la raíz.

---

### Etapa 4 — Aislamiento de Progreso por Perfil y Gran Modularización Arquitectónica
*Commits de referencia: `8986a24` → `0c27435`*

1. **Aislamiento estricto de estado por usuario (`8986a24`):**
   - Corrección crítica para aislar el progreso de mundos, estrellas, monedas e inventario por cada ID/correo de usuario en almacenamiento local y sesión, evitando que dos cuentas en el mismo navegador compartieran avances.
2. **Descomposición modular en 3 Capas (`0c27435`):**
   - `src/App.jsx` pasó de ser un monolito de ~5,000 líneas a un compositor limpio apoyado en vistas por dominio (`src/features/auth`, `landing`, `student`, `teacher`), componentes reutilizables (`src/components/layout`, `src/components/ui`), hooks (`src/hooks/`), reglas de dominio (`src/domain/`) y motores independientes (`src/engines/`).
   - `src/Autonomous.css` (~4,400 líneas) se dividió en hojas temáticas mantenibles bajo `src/styles/` gobernadas por variables semánticas (`tokens.css`).
   - La lógica cliente de `src/supabase.js` (~2,000 líneas) se desacopló en repositorios especializados dentro de `src/data/*Repository.js` con política estricta **sin doble escritura** (Tier 2 → Supabase → caché local).
   - El servidor `server.js` se dividió extrayendo el cliente y los prompts de IA hacia `server/ai/`.

---

### Etapa 5 — Navegación Multi-Vista, Micro-Aprendizaje STEAM y Unificación de Barras
*Commits de referencia: `00604aa` → `8eb3f27`*

1. **Divulgación progresiva y módulos pedagógicos (`00604aa`):**
   - Reorganización de la *landing*, el portal de estudiante y la consola docente en **4 pestañas enfocadas por rol** (`usePortalNavigation.js`) con rastro de *breadcrumbs* (`ViewSubnav.jsx`), eliminando el *scroll* interminable.
   - Creación del sistema de **Micro-Aprendizaje STEAM** (`MicroLearningPanel.jsx`, `pedagogicalModules.js`), **Glosario Contextual** (`ContextualTooltip.jsx`, `pedagogicalGlossary.js`), sección FAQ pedagógica en landing (`LandingFaqPedagogy.jsx`) y guía metodológica para el maestro (`TeacherPedagogyGuide.jsx`).
2. **Eliminación de barras de navegación duplicadas (`8eb3f27`):**
   - Consolidación de toda la navegación superior en `Header.jsx` para que jamás coexistieran dos o tres barras de pestañas simultáneas en pantalla.

---

### Etapa 6 — Despliegue Serverless en Vercel y Tutor PIPO con IA Real (Gemini + Ollama)
*Commits de referencia: `de7b096` → `1a9adaa`*

1. **Soporte Serverless para Vercel (`de7b096`, `84047fd`):**
   - Creación de `api/index.js` y reglas de reescritura en `vercel.json` para servir todas las rutas `/api/*` en producción sin requerir un VPS aparte.
   - Integración del proveedor **Google Gemini API** en `server/ai/ollamaClient.js` con selección automática de modelos actuales, *fallback* ante errores `HTTP 400` de esquemas JSON estrictos y registro claro de diagnósticos upstream.
2. **PIPO Coach Post-Ejercicio y Asesoría Docente Especializada (`1a9adaa`):**
   - Creación de `PipoCoachCard.jsx` y `usePipoExerciseCoach.js` (`POST /api/ai/coach`) integrados en Blockly, Python, `CodeWorldLab` y práctica interactiva para dar retroalimentación formativa inmediata tras cada intento exitoso o fallido.
   - Refinamiento de prompts pedagógicos (`server/ai/prompts.js`), rutas adaptativas del alumno (`useAdaptiveRoute.js`) y panel docente de analítica con IA (`TeacherAiInsightsPanel.jsx` + `useTeacherInsights.js`).
   - Depuración de archivos temporales de entrega parcial (`Enlace_Video.txt`, `GUIA_DEMOSTRACION_SEGUNDO_PARCIAL.md` y PDF de rúbrica).

---

### Etapa 7 — Blockly Funcional en Móvil y Barra Inferior Unificada
*Commits de referencia: `0340a13` → `c3aed9d`*

1. **Blockly 100% táctil y adaptable en celulares (`0340a13`):**
   - Ajuste de `useBlocklyWorkspace.js` y `BlocklyMission.css` con soporte táctil nativo, recálculo automático de dimensiones (`svgResize`) al cambiar de pestaña móvil y *toolbox* compacto que no tapa el área de ensamblaje.
2. **Barra móvil inferior única para todos los roles (`c3aed9d`):**
   - Unificación de la experiencia móvil (`<= 833px`) en una sola barra inferior renderizada por `Header.jsx` para *Visitante*, *Estudiante* y *Docente*, eliminando el componente redundante `MobileBottomBar.jsx` y ocultando botones repetidos en la sub-barra superior.

---

### Etapa 8 — Auditoría Integral de Obsolescencia y Entorno de Documentación (`docs/`)
*Ejecutada en la presente actualización*

1. **Auditoría estática de importaciones, activos, hojas CSS y configuración:**
   - **Eliminación de `src/supabase.js`:** fachada de compatibilidad que quedó con **0 importadores** en todo el proyecto tras la migración a `src/data/*`.
   - **Eliminación de `src/Autonomous.css`:** wrapper obsoleto de 2 líneas; `src/main.jsx` ahora importa directamente `./styles/index.css`.
   - **Eliminación de `public/logo_horizontal.jpg` y `public/logo_vertical.jpg`:** copias duplicadas exactas en la raíz de `public/` (toda la aplicación consume `/images/logo_horizontal.jpg` y `/images/logo_vertical.jpg`), liberando **~2.29 MB** tanto en el repositorio como en el artefacto `dist/`.
   - **Limpieza de selectores CSS muertos y reglas contradictorias:** depuración en `modals.css` (`.story-modal`, `.modal-header-block`, `.pet-companion`, `.pet-face`), `navigation-views.css` (media query móvil duplicada que era anulada inmediatamente abajo), `responsive.css` (`.hud-badge-cloud`, `.pet-companion`), `teacher.css` (`.teacher-course-bar`), `layout.css` (`.brand-badge-icon`, `.sub-nav-title`) y `base.css` (`.offline-caption`).
   - **Corrección de configuración y pruebas:** actualización de `package.json` para que `npm test` ejecute las **2 suites completas (12 pruebas)** en lugar de omitir `crud_and_reports.test.js`, y actualización de `.env.example` documentando `GEMINI_API_KEY` y `GEMINI_MODEL`.
2. **Creación del entorno documental estructurado (`docs/`) y bitácora maestra:**
   - Organización de diagramas en `docs/modelos/` y memoria académica en `docs/entregables/`.
   - Creación de `docs/README.md`, `docs/01-arquitectura-y-capas.md` (absorbiendo y actualizando el antiguo `arquitectura-code-kids.md`), `docs/02-base-de-datos-y-seguridad.md`, `docs/03-modulos-pedagogia-e-ia.md`, `docs/04-api-despliegue-y-pruebas.md`, este `HISTORIAL_Y_BITACORA.md` y la renovación integral de `README.md` sin enlaces rotos.

---

## 🧹 Registro Consolidado de Elementos Obsoletos Eliminados

| Categoría | Archivos / Elementos Eliminados | Motivo de Obsolescencia |
| :--- | :--- | :--- |
| **Prototipos HTML/CSS iniciales** *(Etapa 3)* | `demo.html`, `nivel1-principiante.html`, `nivel2-intermedio.html`, `nivel3-avanzado.html`, `recusos.html`, `css/*`, `js/nivel2-scripts.js`, `styles2.css`, `inicio-styles.css`, `recursos-styles.css` | Reemplazados íntegramente por la SPA modular en React (`src/`). |
| **Scripts SQL y docs preliminares** *(Etapas 3 y 6)* | `codekids_schema_and_seed.sql`, `schema.sql`, `seed.sql`, `rls_policies.sql`, `supabase_expansion_migration.sql`, `apple-DESIGN.md`, `GUIA_DEMOSTRACION_SEGUNDO_PARCIAL.md`, `Enlace_Video.txt` | Consolidados en la carpeta numerada `sql/` y en el nuevo entorno `docs/`. |
| **Componentes de navegación duplicados** *(Etapa 7)* | `src/components/layout/MobileBottomBar.jsx` | Absorbido por la barra inferior móvil unificada para todos los roles en `Header.jsx`. |
| **Fachadas huérfanas de refactorización** *(Etapa 8)* | `src/supabase.js`, `src/Autonomous.css` | Sin uso real tras migrar a `src/data/*` y `src/styles/index.css`. |
| **Activos binarios duplicados** *(Etapa 8)* | `public/logo_horizontal.jpg` (1.30 MB), `public/logo_vertical.jpg` (988 KB) | Duplicados exactos de `public/images/logo_*.jpg` que inflaban `public/` y `dist/`. |
| **Reglas CSS muertas / sobrescritas** *(Etapa 8)* | `.pet-companion*`, `.story-modal`, `.modal-header-block*`, `.hud-badge-cloud`, `.teacher-course-bar`, `.brand-badge-icon`, `.sub-nav-title`, `.offline-caption` y regla móvil duplicada en `navigation-views.css` | Selectores remanentes de componentes antiguos ya reemplazados por `PipoCoachCard` y la barra unificada. |

---

## ✅ Inventario Actual y Estado de Salud del Sistema

| Subsistema | Ubicación Vigente | Estado |
| :--- | :--- | :---: |
| **Frontend Multi-Vista + Accesibilidad + Móvil** | `src/App.jsx`, `src/components/`, `src/features/`, `src/styles/` | ✅ Operativo |
| **Motores Educativos (Blockly, Python, HTML5, JS)** | `src/BlocklyMission.jsx`, `src/PythonMission.jsx`, `src/CodeWorldLab.jsx`, `src/engines/` | ✅ Operativo |
| **Micro-Aprendizaje STEAM y Glosario** | `src/components/ui/MicroLearningPanel.jsx`, `src/data/pedagogical*.js` | ✅ Operativo |
| **Tutor IA PIPO (Gemini Cloud + Ollama Local + Fallback)** | `server/ai/`, `src/hooks/usePipoExerciseCoach.js`, `src/hooks/useAdaptiveRoute.js`, `src/hooks/useTeacherInsights.js` | ✅ Operativo |
| **API RESTful 3FN + Informes SQL + Auth Hardened** | `server.js`, `api/index.js`, `server/api/`, `server/auth/`, `src/services/` | ✅ 38 rutas activas |
| **Esquema PostgreSQL 16+ (14 Tablas 3FN + RLS)** | `sql/01_schema_13_tables.sql` … `sql/05_backup_command.sh` | ✅ Normalizado |
| **Pruebas Automatizadas y Build de Producción** | `npm test` (12/12 tests) y `npm run build` (`dist/` limpio) | ✅ 100% Aprobado |
