# 01. Explicación Técnica y Arquitectura del Código — CodeKids (100%)

Este documento describe de forma factual y exhaustiva cómo está construido internamente el repositorio completo de **CodeKids**, cubriendo su stack tecnológico, estructura de directorios, modelo de datos en PostgreSQL/Supabase, integraciones con APIs externas (Google Gemini, Ollama, Supabase y servicios de seguridad) y el flujo técnico integral entre capas.

---

## 1. Stack Tecnológico y Dependencias

El proyecto opera como un monorepo JavaScript (`"type": "module"`) que unifica una Single Page Application (SPA) en **React 19 + Vite** con un backend modular en **Express 5** compatible tanto con ejecución local como con funciones Serverless en **Vercel**.

### 1.1 Dependencias de Producción (`package.json` y `package-lock.json`)

| Paquete | Versión declarada | Versión instalada (`lock`) | Rol en el sistema |
| :--- | :--- | :--- | :--- |
| `react` | `latest` | `19.3.0` | Motor de componentes y renderizado de interfaz SPA. |
| `react-dom` | `latest` | `19.3.0` | Montaje del DOM (`createRoot`) y portales (`createPortal` para barra móvil). |
| `@phosphor-icons/react` | `^2.1.10` | `2.1.10` | Iconografía vectorial consistente para HUD, mapas, alertas y laboratorios. |
| `blockly` | `^13.3.0` | `13.3.0` | Editor visual de bloques con renderizador `zelos`, localización `es` y serialización. |
| `@supabase/supabase-js` | `^2.118.0` | `2.118.0` | Cliente oficial para consultas/mutaciones REST sobre Supabase PostgreSQL. |
| `express` | `^5.3.0` | `5.3.0` | Framework HTTP para API REST (`/api/v1/*`), Auth (`/api/v1/auth/*`) e IA (`/api/ai/*`). |
| `pg` | `^8.23.1` | `8.23.1` | Pool de conexiones nativo PostgreSQL 16+ para backend cuando existe `DATABASE_URL`. |
| `zod` | `^4.6.7` | `4.6.7` | Validación estricta de payloads de entrada en Auth y de salidas estructuradas de IA. |
| `argon2` | `^0.45.1` | `0.45.1` | Hashing criptográfico Argon2id en el microservicio de autenticación y verificación en Node. |
| `jsonwebtoken` | `^9.0.3` | `9.0.3` | Firma y verificación `RS256` de Access Tokens en el microservicio de autenticación. |
| `helmet` | `^8.3.0` | `8.3.0` | Dependencia de seguridad HTTP declarada; cabeceras reforzadas en `server/auth/middleware.js`. |
| `cookie-parser` | `^1.4.7` | `1.4.7` | Lectura de cookies `HttpOnly` (`__Host-access_token`, `__Host-refresh_token`, `__Host-csrf_token`, `__Host-mfa_challenge`). |
| `nodemailer` | `^10.2.1` | `10.2.1` | Envío de correos de recuperación de contraseña (SMTP real, Ethereal o `jsonTransport`). |

### 1.2 Dependencias de Desarrollo y Herramientas de Ejecución

| Herramienta / Paquete | Versión | Uso |
| :--- | :--- | :--- |
| `vite` | `8.3.0` | Servidor de desarrollo, bundling ESM y compilación optimizada a `dist/`. |
| `@vitejs/plugin-react` | `6.1.1` | Transformación JSX/Fast Refresh para React 19. |
| `supertest` | `7.3.1` | Pruebas de integración HTTP contra los routers Express sin levantar puerto real. |
| `node:test` (nativo Node.js) | Integrado | Ejecutor de las 3 suites automatizadas (18 pruebas en total). |

### 1.3 Scripts NPM (`package.json`)

- `npm run dev` (`vite`): inicia el servidor de desarrollo frontend e integra el backend `/api/*` directamente como middleware en `vite.config.js` (`codekidsOllamaMiddleware`), ejecutando `ensureOllamaReady({ warmup: true, log: true })`.
- `npm run api` (`node server.js`): levanta el servidor HTTP/Express standalone en `127.0.0.1:${API_PORT || 3001}`.
- `npm run ollama:check`: verifica disponibilidad y realiza calentamiento del proveedor local Ollama.
- `npm test`: ejecuta `node --test server/auth/__tests__/auth.security.test.js server/api/__tests__/crud_and_reports.test.js server/ai/__tests__/ai_utilities.test.js`.
- `npm run build` (`vite build`): genera el bundle de producción en `dist/`.
- `npm run preview` (`vite preview`): previsualiza el build con el mismo middleware API en `/api/*`.

### 1.4 Variables de Entorno (`.env.example` y código)

| Variable | Ámbito | Valor por defecto / Formato | Función |
| :--- | :--- | :--- | :--- |
| `API_PORT` | Backend local | `3001` | Puerto HTTP de `server.js` en modo standalone. |
| `GEMINI_API_KEY` / `GOOGLE_API_KEY` | Backend IA | Clave Google Gemini | Activa el proveedor en la nube Google Gemini como primario para PIPO. |
| `GEMINI_MODEL` | Backend IA | `gemini-3.5-flash-lite` (ejemplo) | Modelo preferido antepuesto a la cadena por defecto (ignora `gemini-1.x` y `gemini-2.x`). |
| `OLLAMA_URL` | Backend IA local | `http://127.0.0.1:11434` | Endpoint de Ollama cuando no hay clave de Gemini. |
| `OLLAMA_MODEL` | Backend IA local | `qwen2.5:3b` | Modelo local por defecto en Ollama. |
| `PIPO_AI_DISABLE_SPAWN` | Backend IA (tests) | `'1'` opcional | Desactiva el intento de lanzar `ollama serve` en subproceso. |
| `VITE_SUPABASE_URL` / `SUPABASE_URL` | Frontend / Backend | `https://<ref>.supabase.co` | URL del proyecto Supabase (sanitizada automáticamente). |
| `VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY` | Frontend / Backend | `sb_publishable_...` / JWT | Llave pública `anon` sujeta a RLS. |
| `VITE_SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Backend (`db.client.js`) | Opcional | Llave privilegiada priorizada en `src/services/db.client.js`. |
| `DATABASE_URL` | Backend Node (`pg`) | `postgres://...` | Activa consultas SQL directas parametrizadas vía `pg.Pool`. |
| `AUTH_FORCE_MEMORY_STORE` | Auth (`server/auth/store.js`) | `'1'` opcional | Fuerza almacén en memoria en `AuthStore` aunque exista `DATABASE_URL`. |
| `AUTH_FAST_CRYPTO_FOR_TESTS` | Auth (`crypto.js`) | `'1'` en tests | Reduce `memoryCost` de Argon2id de `65536` (64 MiB) a `16384` (16 MiB). |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` | Auth (`crypto.js`) | PEM RSA-2048 | Llaves RS256 para JWT; si faltan, se genera un par RSA-2048 efímero en memoria. |
| `TOTP_ENCRYPTION_KEY` | Auth (`crypto.js`) | Secreto maestro | Derivado con SHA-256 para cifrar secretos 2FA/TOTP con AES-256-GCM. |
| `HIBP_ONLINE_CHECK` | Auth (`crypto.js`) | `'true'` opcional | Habilita consulta k-Anonymity a Have I Been Pwned además del diccionario local de 100k. |
| `ENFORCE_HTTPS` | Auth (`middleware.js`) | `'true'` opcional | Rechaza tráfico HTTP plano (`403`) en endpoints `/api/v1/auth/*`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `APP_ORIGIN` | Auth (`mailer.js`) | `http://localhost:5173` | Transporte SMTP para recuperación de contraseña; fallback a Ethereal o `jsonTransport`. |

### 1.5 Configuración de Enrutamiento y Despliegue (`vercel.json` y `api/index.js`)

- **`vercel.json`** define dos reglas `rewrites`:
  1. `/api/(.*)` → `/api/index` (función Serverless de Vercel).
  2. `/((?!api/).*)` → `/index.html` (enrutamiento SPA cliente).
- **`api/index.js`** exporta el handler por defecto delegando cualquier solicitud `/api/*` a `handleApiRequest(req, res)` de `server.js`.
- **`vite.config.js`** monta `codekidsOllamaMiddleware()`, interceptando `/api/` tanto en `configureServer` (`npm run dev`) como en `configurePreviewServer` (`npm run preview`).

---

## 2. Arquitectura y Estructura de Carpetas

El código implementa una **arquitectura en 3 capas** (Presentación, Lógica de Negocio/API/Motores y Acceso a Datos/Persistencia) con aislamiento estricto del bundle de navegador frente a librerías exclusivas de Node.js (`pg`, `argon2`, `node:crypto`).

### 2.1 Árbol Completo de Directorios y Archivos

```text
CODE KIDS/
├── .env.example                          # Plantilla de variables de entorno
├── .gitignore                            # Exclusión de node_modules, dist y .env*
├── HISTORIAL_Y_BITACORA.md               # Bitácora cronológica de ingeniería por etapas
├── README.md                             # Portada y guía rápida del repositorio
├── index.html                            # Documento HTML raíz (viewport mobile, Google Fonts, #root)
├── package.json                          # Dependencias, tipo ESM y scripts npm
├── package-lock.json                     # Lockfile exacto de dependencias
├── server.js                             # Ensamblador Express 5 unificado (/api/v1/auth, /api/v1, /api)
├── supabase_expansion_payload.json       # Catálogo JSON curricular (Python avanzado, HTML5, JS)
├── vercel.json                           # Rewrites SPA + Serverless Vercel
├── vite.config.js                        # Configuración Vite + middleware local /api/*
│
├── api/
│   └── index.js                          # Entrypoint Serverless Vercel para /api/*
│
├── docs/                                 # Documentación técnica y académica
│   ├── README.md                         # Índice de documentación
│   ├── 01-arquitectura-y-capas.md        # Guía de arquitectura 3 capas
│   ├── 02-base-de-datos-y-seguridad.md   # Documentación de BD 3FN, RLS y Auth
│   ├── 03-modulos-pedagogia-e-ia.md      # Documentación de módulos STEAM y PIPO
│   ├── 04-api-despliegue-y-pruebas.md    # Documentación de API y pruebas
│   ├── entregables/
│   │   └── descripcion_proyecto.docx     # Memoria descriptiva académica
│   ├── modelos/
│   │   ├── modelo_relacional.pdf         # Diagrama relacional exportado en PDF
│   │   └── modelo_relacional.svg         # Diagrama relacional vectorial SVG
│   └── notebooklm/                       # Documentación integral para NotebookLM
│
├── public/
│   └── images/                           # Activos visuales servidos estáticamente
│       ├── hero-codekids.png             # Ilustración hero del robot Pipo
│       ├── logo_horizontal.jpg           # Logotipo oficial apaisado (barra y footer)
│       ├── logo_vertical.jpg             # Logotipo vertical e ícono favicon/touch
│       ├── python-lab.png                # Ilustración mundo Python / Funciones
│       ├── teacher-studio.png            # Ilustración consola docente
│       ├── world-cave.png                # Ilustración La Cueva de las Decisiones
│       ├── world-forest.png              # Ilustración El Bosque de las Secuencias
│       └── world-island.png              # Ilustración La Isla de los Bucles
│
├── server/                               # Capa 2 Backend Modular (Node.js / Express 5)
│   ├── ai/                               # Subsistema de IA PIPO (Gemini + Ollama + Caché + Zod)
│   │   ├── __tests__/
│   │   │   └── ai_utilities.test.js      # 6 pruebas de contratos JSON y caché de IA
│   │   ├── aiCacheStore.js               # Caché híbrido Memoria + PostgreSQL/Supabase (ia_cache_resultados)
│   │   ├── ollamaClient.js               # Cliente híbrido Gemini (Interactions + generateContent) / Ollama + askStructuredAi
│   │   ├── prompts.js                    # Prompts y esquemas para ruta adaptativa, evaluación, asesoría y coach
│   │   ├── routes.js                     # Router /api/health y 10 rutas /api/ai/*
│   │   ├── schemas/
│   │   │   ├── studentSchemas.js         # JSON Schemas y Zod Schemas (micro-challenge, progressive-hint, cause-effect)
│   │   │   └── teacherSchemas.js         # JSON Schemas y Zod Schemas (group-radar, blockage-alerts, exercise-variation)
│   │   └── services/
│   │       ├── aiStudentService.js       # Lógica IA estudiante + fallbacks deterministas + caché
│   │       └── aiTeacherService.js       # Lógica IA docente + agregación determinista + reconciliación numérica
│   ├── api/                              # Controladores RESTful 3FN (/api/v1/*)
│   │   ├── __tests__/
│   │   │   └── crud_and_reports.test.js  # 4 pruebas CRUD completo e informes analíticos SQL
│   │   └── routes.js                     # 22 endpoints REST v1 conectados a src/services/
│   └── auth/                             # Microservicio de Autenticación Endurecida (/api/v1/auth/*)
│       ├── __tests__/
│       │   └── auth.security.test.js     # 8 pruebas de seguridad (Argon2id, CSRF, Rate Limit, 2FA, etc.)
│       ├── crypto.js                     # Argon2id, RS256 JWT, TOTP AES-256-GCM, tokens opacos, sanitizador URL
│       ├── data/
│       │   └── breached-top100k.txt      # Diccionario local de 100,000 contraseñas filtradas
│       ├── mailer.js                     # Nodemailer para enlaces de recuperación de un solo uso
│       ├── middleware.js                 # Cabeceras CSP/HSTS, cookies __Host-*, CSRF doble envío, requireAuth
│       ├── routes.js                     # 11 endpoints de autenticación endurecida y OAuth2 PKCE
│       ├── schema.sql                    # DDL de 5 tablas de seguridad (users, oauth_accounts, user_sessions, etc.)
│       └── store.js                      # AuthStore híbrido PostgreSQL (pg.Pool) / memoria
│
├── sql/                                  # Scripts DDL/DML/DCL y respaldos PostgreSQL 16+ / Supabase
│   ├── 01_schema_13_tables.sql           # DDL normalizado en 3FN (14 tablas, CHECKs, índices y 3 triggers)
│   ├── 02_roles_and_rls.sql              # Roles PostgreSQL, CLS (REVOKE SELECT), vista pública y políticas RLS
│   ├── 03_seed_data.sql                  # Datos semilla académicos iniciales (roles, 7 usuarios, 4 mundos, 12 misiones, etc.)
│   ├── 04_analytical_queries.sql         # 3 informes analíticos complejos + resumen global de economía
│   ├── 05_backup_command.sh              # Script bash pg_dump para respaldo lógico completo
│   ├── 06_ai_cache_table.sql             # DDL de tabla ia_cache_resultados (caché persistente de IA)
│   └── backup.sql                        # Volcado SQL completo de respaldo
│
└── src/                                  # Aplicación Frontend React 19 + Capa de Servicios Compartidos
    ├── App.jsx                           # Compositor raíz multi-vista y coordinador de sesión/laboratorios
    ├── BlocklyMission.css                # Estilos del espacio Blockly y tabs móviles
    ├── BlocklyMission.jsx                # Laboratorio visual de bloques con PIPO y herramientas IA
    ├── CodeWorldLab.jsx                  # Laboratorio multilenguaje HTML5 (holograma) y JavaScript (tests)
    ├── PresentationLanding.css           # Estilos específicos de la landing institucional
    ├── PresentationLanding.jsx           # Contenedor multi-vista de la landing pública (4 pestañas)
    ├── PythonMission.css                 # Estilos compartidos de laboratorios de código escrito
    ├── PythonMission.jsx                 # Laboratorio Python (3 etapas grilla + 3 etapas funciones)
    ├── blocklyChallenges.js              # Catálogo de 12 retos Blockly + lecciones y pistas base
    ├── expansionCatalog.js               # Compilador/transpilador Python, evaluador DOM HTML5 y sandbox JS
    ├── main.jsx                          # Punto de entrada React (`createRoot`) e importación CSS raíz
    │
    ├── components/                       # Componentes transversales reutilizables
    │   ├── layout/                       # Estructura global
    │   │   ├── AccessibilityMenu.jsx     # Popover de tema, escala tipográfica, contraste, animaciones y audio
    │   │   ├── Footer.jsx                # Pie de página con accesos directos por rol
    │   │   ├── Glyphs.jsx                # Iconos vectoriales de avatares y habilidades (`AvatarGlyph`, `SkillGlyph`)
    │   │   ├── Header.jsx                # Navbar unificada, HUD contextual y barra móvil inferior única (`createPortal`)
    │   │   └── StatCard.jsx              # Tarjeta métrica KPI reutilizable
    │   └── ui/                           # Primitivas de aprendizaje y retroalimentación
    │       ├── BlocklyBriefingPanel.jsx  # Panel lateral de Blockly (Pipo, metas, cápsula y pistas progresivas)
    │       ├── CauseEffectComparator.jsx # Comparador visual «Lo que pasó vs. Lo que debía pasar»
    │       ├── ContextualTooltip.jsx     # Tooltip accesible por teclado/clic/Escape
    │       ├── FormattedInstructions.jsx # Renderizador Markdown simplificado para consignas
    │       ├── MicroChallengeCard.jsx    # Micro-reto interactivo (`order-steps`, `fix-bug`, `fill-value`)
    │       ├── MicroLearningPanel.jsx    # Cápsula STEAM con stepper 3 pasos y tabs Conceptos/Tips/Errores
    │       ├── MissionWorkspaceShell.jsx # Shell unificado para laboratorios Python, HTML5 y JS
    │       ├── PipoCoachCard.jsx         # Tarjeta de coaching post-ejercicio + botones de remediación IA
    │       ├── ProgressiveHintStepper.jsx# Stepper de 3 niveles de pistas contextuales IA
    │       ├── RobotGridStage.jsx        # Tablero 3×3 reutilizable para Blockly y Python
    │       └── ViewSubnav.jsx            # Breadcrumbs de navegación contextual
    │
    ├── data/                             # Capa 3 Cliente: HTTP, Supabase, Almacenamiento Local y Contenido
    │   ├── aiRepository.js               # Cliente de los 10 endpoints POST /api/ai/*
    │   ├── assignmentsRepository.js      # CRUD de retos y entregas (Tier 2 → Supabase → caché local)
    │   ├── authRepository.js             # Login, registro, cambio de clave y reset CSRF/Tier 2/Supabase
    │   ├── classroomRepository.js        # Carga de cursos, directorio, matrículas y entregas
    │   ├── classroomStats.js             # Cómputo de promedios, inferencia de plantillas y resolución de aula
    │   ├── expansionRepository.js        # Lectura/upsert del paquete de expansión en Supabase
    │   ├── httpClient.js                 # `callTier2Api`, `fetchWithCsrf` y `postAiEndpoint`
    │   ├── landingContent.js             # Textos y estadísticas de la landing pública
    │   ├── pedagogicalGlossary.js        # 12 términos STEAM, tooltips, guías docentes y FAQ
    │   ├── pedagogicalModules.js         # 8 módulos completos de micro-aprendizaje STEAM
    │   ├── reportsRepository.js          # Cliente de reportes analíticos y ranking con fallback local
    │   ├── seedData.js                   # Cuentas institucionales semilla, cursos base y parser IDs INT4
    │   ├── storageStore.js               # Persistencia segura `localStorage` con aislamiento por usuario
    │   └── studentRepository.js          # Carga de HUD, XP/monedas, compra y selección de avatares
    │   └── supabaseClient.js             # Instancia única y sanitizada de `@supabase/supabase-js`
    │
    ├── domain/                           # Reglas de negocio puras y catálogos de dominio
    │   ├── gamificationCatalog.js        # Tienda de avatares, diagnóstico y constructor de 7 mundos
    │   └── progressRules.js              # Rachas, badges, fusión remota, catálogo docente y fallbacks IA
    │
    ├── engines/                          # Motores puros de simulación y previsualización
    │   ├── blocklyConfig.js              # Definición de bloques `ck_*`, toolboxes, AST y evaluador
    │   ├── gridPhysics.js                # Física 3×3: coordenadas, colisiones, giros y avance
    │   ├── hologramPreview.js            # Plantilla `srcDoc` adaptativa por tema y snippets HTML/JS
    │   └── pythonGridEngine.js           # Parser/intérprete Python de tablero con validación de sangría
    │
    ├── features/                         # Módulos funcionales de interfaz por dominio
    │   ├── auth/
    │   │   ├── AuthCurriculumPreview.jsx # Bento curricular de 7 mundos bajo el formulario de acceso
    │   │   ├── LoginView.jsx             # Pantalla Login / Registro / Recuperación de clave + estado Supabase
    │   │   └── RegisterFields.jsx        # Selector de rol (Estudiante/Docente), apodo y avatar inicial
    │   ├── landing/
    │   │   ├── LandingFaqPedagogy.jsx    # Stepper de fases metodológicas + acordeón FAQ
    │   │   └── LandingSections.jsx       # Hero, Objetivos, Metodología, Filtro de 7 mundos y Audiencias
    │   ├── student/
    │   │   ├── AssessmentView.jsx        # Test diagnóstico (paso a paso o 4 preguntas) con pistas
    │   │   ├── AvatarShopModal.jsx       # Tienda modal con validación de saldo y equipamiento
    │   │   ├── InteractiveExercise.jsx   # Mini-ejercicios sin Blockly (orden, bucle, condicional)
    │   │   ├── ResultView.jsx            # Resultado diagnóstico + cápsula de refuerzo inmediato
    │   │   ├── StudentAssignmentModal.jsx# Modal/pantalla para resolver tareas escolares en cualquier motor
    │   │   ├── StudentAssignmentsSection.jsx # Lista filtrable de retos asignados y selector de curso
    │   │   ├── StudentDashboard.jsx      # Orquestador del portal estudiante en 4 pestañas
    │   │   ├── StudentLabsTab.jsx        # Lanzadera de 5 estaciones + retos escolares
    │   │   ├── StudentLearnTab.jsx       # Selector de módulos teóricos + mapa de mundos
    │   │   ├── StudentOverviewTab.jsx    # Resumen diario, KPIs, ruta PIPO y brújula de habilidades
    │   │   ├── StudentPractice.jsx       # Entorno Blockly libre con PipoCoachCard y remediación IA
    │   │   ├── StudentProfilePanel.jsx   # Tarjeta de perfil, progreso de nivel y 3 insignias
    │   │   ├── StudentProgressTab.jsx    # Dominio por habilidad + glosario STEAM buscable
    │   │   └── WorldMapSection.jsx       # Mapa de 7 mundos (22 nodos), filtros por tema/dificultad
    │   └── teacher/
    │       ├── AssignmentResultsPanel.jsx# CRUD de retos publicados, variaciones IA y calificación
    │       ├── CreateAssignmentPanel.jsx # Publicador de retos multi-curso con generador de variaciones
    │       ├── CreateCourseCard.jsx      # Formulario de creación de cursos con preselección de alumnos
    │       ├── ExerciseVariationPreview.jsx # Vista previa de variación equivalente lista para asignar
    │       ├── GroupWeaknessRadarCard.jsx# Radar Top 3 falencias + actividad de repaso de 10 minutos
    │       ├── SqlAnalyticalReportsPanel.jsx # Visor de los 4 reportes de desempeño del curso
    │       ├── StudentBlockageAlertsCard.jsx # Tarjetas de alerta temprana de bloqueo con descarte
    │       ├── StudentDirectoryCard.jsx  # Directorio filtrable de alumnos y matrícula/retiro
    │       ├── TeacherAiInsightsPanel.jsx# Asesoría PIPO con enfoque personalizado y asignación en 1 clic
    │       ├── TeacherDashboard.jsx      # Orquestador consola docente en 4 pestañas
    │       └── TeacherPedagogyGuide.jsx  # Acordeones de guía didáctica para el profesor
    │
    ├── hooks/                            # Custom Hooks de estado, sesión, navegación, motores e IA
    │   ├── useAccessibility.js           # Sincronización de tema/escala/contraste/movimiento en <html>
    │   ├── useAdaptiveRoute.js           # Consumo de /api/ai/student-route con AbortController y fallback
    │   ├── useAppSession.js              # Sesión, hidratación remota, recompensas, tienda y entregas
    │   ├── useAudioEffects.js            # Web Audio API (`playSnapTone`, `playSfx`)
    │   ├── useBlocklyWorkspace.js        # Ciclo de vida Blockly, ResizeObserver, móvil y paso a paso
    │   ├── useClassroomState.js          # Estado reactivo de cursos, matrículas, retos y calificaciones
    │   ├── useCodeSnippetEditor.js       # Inserción de snippets y Tab en `<textarea>` + detección viewport
    │   ├── usePipoExerciseCoach.js       # Solicitud de coaching post-ejercicio (/api/ai/coach)
    │   ├── usePortalNavigation.js        # Estado de pestañas por rol y constructor de breadcrumbs
    │   ├── useStudentAiTools.js          # Pistas 3 niveles, micro-retos y causa/efecto con caché de sesión
    │   ├── useTeacherAiUtilities.js      # Radar grupal, alertas de bloqueo (descarte persistido) y variaciones
    │   └── useTeacherInsights.js         # Asesoría pedagógica docente (/api/ai/teacher-insights)
    │
    ├── services/                         # Capa de Servicios Backend (Node / Express / Fallback 3FN)
    │   ├── classroom.service.js          # CRUD matrículas, ranking, retos y entregas/calificaciones
    │   ├── db.client.js                  # Pool pg + Supabase client + almacén relacional 3FN en memoria/storage
    │   ├── gamification.service.js       # Mapa de misiones, catálogo tienda, compra con saldo y recompensas
    │   ├── index.js                      # Barrel export de servicios
    │   ├── password.util.js              # Hashing/verificación PBKDF2-HMAC-SHA256 + soporte Argon2id
    │   ├── reports.service.js            # 3 consultas SQL analíticas complejas + resumen de economía
    │   └── users.service.js              # Registro, login criptográfico, cambio de clave, HUD y desactivación
    │
    └── styles/                           # Sistema CSS modular gobernado por design tokens
        ├── index.css                     # Orquestador de importación de las 14 hojas temáticas
        ├── tokens.css                    # Variables CSS semánticas (`[data-theme="dark"]` y `"light"`)
        ├── a11y.css                      # Reglas de escala tipográfica, alto contraste y reduced-motion
        ├── ai-utilities.css              # Estilos de pistas 3 niveles, micro-retos, causa/efecto, radar y alertas
        ├── auth.css                      # Estilos de login, registro y tarjetas glassmorphism
        ├── base.css                      # Reset base, tipografía, secciones tile y helpers
        ├── buttons.css                   # Botones primarios, píldoras, CTA 3D lime y filtros
        ├── layout.css                    # Navbar global, sub-nav HUD, breadcrumbs y footer
        ├── modals.css                    # Tienda de avatares y modales de resultados
        ├── navigation-views.css          # Transiciones de vista y barra inferior móvil unificada
        ├── pedagogy.css                  # Cápsulas STEAM, stepper, tooltips y acordeones
        ├── responsive.css                # Cascada responsiva (`1068px → 960px → 833px → 640px → 480px`)
        ├── student.css                   # Portal estudiante, mapa de mundos y tarjetas de misión
        ├── teacher.css                   # Consola docente, directorio y reportes
        └── workspace-shared.css          # Cabeceras compartidas de laboratorios y ejercicios
```

---

## 3. Base de Datos (Supabase y PostgreSQL 16+)

El repositorio contiene un diseño relacional formal en **Tercera Forma Normal (3FN)** complementado con una tabla de caché de IA y un esquema separado para el microservicio de autenticación endurecida.

### 3.1 Modelo Relacional Principal en 3FN (`sql/01_schema_13_tables.sql` — 14 Tablas)

Aunque el archivo conserva el nombre histórico `01_schema_13_tables.sql`, define **14 tablas normalizadas** (con extensiones `citext` y `pgcrypto`):

| # | Tabla | Clave Primaria / Unicidad | Claves Foráneas / Relaciones | Propósito y Restricciones Clave |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `roles` | `id` (`SMALLINT`), `nombre_rol` (`UNIQUE`) | — | Catálogo cerrado (`CHECK`: `'estudiante'`, `'docente'`, `'admin'`). |
| 2 | `usuarios` | `id` (`BIGINT`), `auth_uid` (`UUID UNIQUE`), `correo` (`CITEXT UNIQUE`) | `rol` → `roles(nombre_rol)`, `rol_id` → `roles(id)` | Identidad, hash de contraseña (`contrasena_hash`), `es_perfil_rapido`, `intentos_fallidos`, `bloqueado_hasta`, `activo` (borrado lógico). |
| 3 | `catalogo_avatares` | `id` (`VARCHAR(32)`) | — | Catálogo de avatares (`astronaut`, `dragon`, `cat`, `robot`, `fox`, `unicorn`), costo >= 0 y `tono_tema`. |
| 4 | `perfiles_gamificacion` | `usuario_id` (`BIGINT`) | `usuario_id` → `usuarios(id)` (1:1), `avatar_activo_id` → `catalogo_avatares(id)` | XP >= 0, columna generada `nivel_actual GENERATED ALWAYS AS ((puntos_xp / 100) + 1) STORED`, `saldo_monedas >= 0`, `dias_racha`, `puntajes_diagnostico` (`JSONB`). |
| 5 | `inventario_avatares_usuario` | `(usuario_id, avatar_id)` | `usuario_id` → `usuarios(id)`, `avatar_id` → `catalogo_avatares(id)` | Relación N:M de avatares desbloqueados con fecha `desbloqueado_en`. |
| 6 | `catalogo_insignias` | `id` (`VARCHAR(40)`), `codigo_insignia` (`UNIQUE`) | — | Medallas curriculares (`PRIMER_CODIGO`, `MASTER_BUCLES`, `LOGICA_ACERO`, `DEPURADOR_PRO`) y `requisito_xp`. |
| 7 | `insignias_usuario` | `(usuario_id, insignia_id)` | `usuario_id` → `usuarios(id)`, `insignia_id` → `catalogo_insignias(id)` | Relación N:M de medallas obtenidas con `fecha_desbloqueo` / `otorgada_en`. |
| 8 | `mundos` | `id` (`VARCHAR(40)`), `slug` (`UNIQUE`), `orden_mundo` (`UNIQUE`) | — | Mundos temáticos (`CHECK` en `Secuencias`, `Bucles`, `Condicionales`, `Funciones`, `Python`, `HTML5`, `JavaScript`). |
| 9 | `misiones` | `id` (`VARCHAR(50)`), `slug` (`UNIQUE`), `UNIQUE (mundo_id, orden_etapa)` | `mundo_id` → `mundos(id)` (1:N) | Ejercicios (`orden_etapa` 1..20), `plantilla_id`, `configuracion_tablero` (`JSONB`), `programa_semilla` (`JSONB`), recompensas XP/monedas. |
| 10 | `progreso_misiones_usuario` | `(usuario_id, mision_id)` | `usuario_id` → `usuarios(id)`, `mision_id` → `misiones(id)` | Estado (`bloqueada`, `disponible`, `completada`), `estrellas_ganadas` (0..3), `cantidad_intentos`, `ultima_evidencia`, `estado_espacio_trabajo` (`JSONB`). |
| 11 | `aulas` | `id` (`BIGINT`), `codigo_acceso` (`UNIQUE`), `codigo_grupo` (`UNIQUE`) | `docente_id` → `usuarios(id)` (`ON DELETE RESTRICT`) | Cursos escolares (`5° A`, `6° B` o dinámicos), `grado`, `anio_escolar`. |
| 12 | `matriculas_aula` | `(aula_id, estudiante_id)` | `aula_id` → `aulas(id)`, `estudiante_id` → `usuarios(id)` | Inscripción N:M de estudiantes en cursos. |
| 13 | `retos_aula` | `id` (`BIGINT`) | `aula_id` → `aulas(id)`, `mision_id` → `misiones(id)` (`ON DELETE RESTRICT`) | Retos escolares publicados por el docente en un aula. |
| 14 | `entregas_retos` | `id` (`BIGINT`), `UNIQUE (reto_id, estudiante_id)` | `reto_id` → `retos_aula(id)`, `estudiante_id` → `usuarios(id)` | Solución (`texto_evidencia`), `puntuacion` (`0.00–5.00`), `puntaje` (`0–100`), `cantidad_intentos`, `logrado`, `retroalimentacion_ia`, `recomendacion_docente`, `estado`. |

#### Tabla 15 del Modelo de Aplicación: Caché de IA (`sql/06_ai_cache_table.sql`)
- **`ia_cache_resultados`**: `cache_key` (`VARCHAR(160) PK`), `tipo` (`CHECK` en `'group-radar'`, `'blockage-alerts'`, `'exercise-variation'`, `'progressive-hint'`, `'micro-challenge'`, `'cause-effect'`), `grupo_codigo`, `input_hash` (`VARCHAR(64)`), `payload_json` (`JSONB`), `fuente`, `creado_en`, `expira_en`. Indexada por `(tipo, grupo_codigo)` y `expira_en`.

#### Esquema Adicional de Expansión Curricular (`supabase_expansion_payload.json` y `src/data/expansionRepository.js`)
Para sincronizar los 3 mundos avanzados (`laboratorio-python`, `ciudadela-html`, `neo-tokio-javascript`) y sus 7 misiones escritas, `expansionRepository.js` realiza `select` y `upsert` sobre las tablas `mundos` (esperando `slug`, `titulo`, `descripcion`, `tecnologia`, `orden`, `icono`) y `misiones` (esperando `mundo_id`, `titulo`, `slug`, `contexto_narrativo`, `instrucciones_md`, `codigo_inicial`, `codigo_solucion`, `reglas_validacion`, `pistas`, `xp_recompensa`, `monedas_recompensa`, `orden`). Si las columnas o filas de expansión no están presentes en Supabase, el frontend utiliza automáticamente los datos embebidos de `supabase_expansion_payload.json`.

#### Esquema del Microservicio de Seguridad Endurecida (`server/auth/schema.sql` — 5 Tablas)
Pensado para despliegue dedicado de `/api/v1/auth/*` en PostgreSQL 16+:
1. `users` (`UUID PK`, `email CITEXT UNIQUE`, `password_hash` Argon2id, `failed_login_attempts`, `locked_until`, `totp_enabled`, `totp_secret_enc BYTEA`, `totp_backup_codes_hash TEXT[]`).
2. `oauth_accounts` (`provider`, `provider_user_id`, `user_id` FK).
3. `user_sessions` (`id UUID PK`, `token_family_id`, `refresh_token_hash CHAR(64) UNIQUE`, `replaced_by_session_id`, `revoked_at`, `revocation_reason`).
4. `password_reset_tokens` (`selector CHAR(24) UNIQUE`, `verifier_sha256 CHAR(64)`, `expires_at`, `used_at`).
5. `auth_audit_logs` (`BIGSERIAL PK`, `email_sha256`, `event_type`, `ip_address INET`, `session_id`, `metadata JSONB`).

### 3.2 Triggers PL/pgSQL (`sql/01_schema_13_tables.sql`)

1. **`trg_sync_usuario_rol` → `fn_sync_usuario_rol()`**: mantiene sincronizadas las columnas `rol` y `rol_id` en `usuarios` antes de `INSERT` o `UPDATE` y actualiza `actualizado_en`.
2. **`trg_sync_aula_fields` → `fn_sync_aula_fields()`**: sincroniza automáticamente `nombre_grupo <-> nombre` y `codigo_acceso <-> codigo_grupo` en `aulas`.
3. **`trg_sync_entrega_puntuacion` → `fn_sync_entrega_puntuacion()`**: convierte bidireccionalmente entre escala porcentual entera `puntaje` (`0–100`) y escala decimal académica `puntuacion` (`0.00–5.00` mediante `ROUND((puntaje / 20.0)::numeric, 2)`), y sincroniza `fecha_entrega <-> entregado_en`.

### 3.3 Roles, Seguridad a Nivel de Columna y RLS (`sql/02_roles_and_rls.sql`)

- **Roles de base de datos (`NOLOGIN`)**:
  - `rol_estudiante`: `SELECT` en catálogos, aulas, retos, entregas y columnas públicas de `usuarios`; `UPDATE` en su propio `perfiles_gamificacion`; `INSERT/UPDATE` en `progreso_misiones_usuario`; `INSERT` en `entregas_retos`, `inventario_avatares_usuario` e `insignias_usuario`.
  - `rol_docente`: lectura de catálogos, perfiles y progreso; CRUD completo (`SELECT, INSERT, UPDATE, DELETE`) sobre `aulas`, `matriculas_aula` y `retos_aula`; `SELECT, UPDATE` sobre calificaciones y feedback en `entregas_retos`.
  - `rol_admin`: `ALL PRIVILEGES` sobre todas las tablas y secuencias.
- **Protección de Columnas Sensibles (Column-Level Security)**:
  - Se revoca `SELECT` completo sobre `usuarios` para `PUBLIC`, `rol_estudiante`, `rol_docente`, `anon` y `authenticated`, concediendo `SELECT` únicamente sobre columnas no sensibles (excluyendo `contrasena_hash`, `intentos_fallidos` y `bloqueado_hasta`).
  - Se expone la vista `public.vista_usuarios_publica` sin campos de seguridad.
- **Row Level Security (RLS)**:
  - Activado (`ENABLE ROW LEVEL SECURITY`) en las **14 tablas** del esquema principal.
  - Se apoya en 3 funciones `SECURITY DEFINER` / `STABLE`: `public.current_usuario_id()` (resuelve por `auth.uid()` o claim JWT `request.jwt.claim.app_user_id`), `public.current_usuario_rol()` y `public.is_pedagogical_demo_context()` (permite pruebas de laboratorio cuando `auth.uid() IS NULL` y `app.allow_anon_demo = 'true'`, desactivable en la nube con `ALTER DATABASE postgres SET app.allow_anon_demo = 'false'`).
  - Políticas implementadas por tabla: catálogos de lectura general; `usuarios` filtrada por propietario/docente/admin; `perfiles_gamificacion` y `progreso_misiones_usuario` actualizables únicamente por el propietario (`auth.uid()` o `current_usuario_id()`); `aulas`, `matriculas_aula` y `retos_aula` editables por el docente titular o admin; `entregas_retos` insertables por el alumno y calificables por el docente propietario del aula.

### 3.4 Autenticación, Criptografía y Conexión con Supabase

El proyecto implementa dos capas de autenticación complementarias:
1. **Flujo operativo conectado a la interfaz y al modelo 3FN (`src/data/authRepository.js` + `/api/v1/users/*` + `src/services/users.service.js` + `src/services/password.util.js`)**:
   - Deriva y verifica contraseñas con **PBKDF2-HMAC-SHA256** (`100,000` iteraciones, Web Crypto API isomórfico en Node y navegador, formato `pbkdf2_sha256$100000$<salt>$<hex>`) usando comparación en tiempo constante (`constantTimeEqual`), además de soportar hashes `$argon2` en Node.
   - Si falla la red local y la cuenta pertenece a las cuentas institucionales semilla (`sofi@codekids.edu.co`, `mateo@codekids.edu.co`, `valeria@codekids.edu.co`, `alex.profe@codekids.edu.co`), valida localmente con `UNIVERSITY_ACCOUNTS` (`SEED_DEMO_PASSWORD_HASH` de `CodeKids2026*`).
2. **Microservicio de Autenticación Endurecida (`server/auth/` en `/api/v1/auth/*`)**:
   - Hashing **Argon2id** (`64 MiB` en producción, `timeCost: 3`, `parallelism: 4`) + hash dummy anti-enumeración por tiempo.
   - Verificación contra diccionario local de 100,000 contraseñas filtradas (`breached-top100k.txt`) y soporte opcional HIBP k-Anonymity.
   - Tokens Access **JWT RS256** (TTL 10 min) y Refresh Tokens opacos (384 bits, TTL 7 días) con rotación por familias (`token_family_id`): si se detecta reúso de un token rotado, revoca toda la familia de sesiones.
   - Cookies con prefijo `__Host-` (`HttpOnly`, `Secure`, `SameSite`), protección CSRF doble envío (`/api/v1/auth/csrf`), Rate Limiting (máx. 5 intentos en 15 min por IP+emailHash + backoff exponencial hasta 900s + bloqueo progresivo de cuenta 5/15/60 min), recuperación con tokens `selector.verifier` (15 min, un solo uso) vía Nodemailer, 2FA/TOTP opcional cifrado con AES-256-GCM y preparación OAuth2/OIDC con PKCE (`S256`).
   - El frontend consume actualmente `/api/v1/auth/csrf`, `/api/v1/auth/password-reset/request` y `/api/v1/auth/logout` desde `authRepository.js`.

**Conexión con Supabase**:
- **Desde el Frontend (`src/data/supabaseClient.js`)**: lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, limpia comillas y sufijos `/rest/v1` o `/auth/v1` mediante `cleanSupabaseUrl()` para evitar errores de ruta, verifica `isSupabaseConfigured` y crea el cliente `@supabase/supabase-js` con `persistSession: false`.
- **Desde el Backend (`src/services/db.client.js`)**: soporta tres niveles de acceso ordenados por prioridad:
  1. **PostgreSQL directo (`pg.Pool`)**: mediante `executePostgresQuery(sql, params)` si `DATABASE_URL` está definida.
  2. **Supabase JS (`supabaseClient`)**: priorizando `SUPABASE_SERVICE_ROLE_KEY` o `ANON_KEY`.
  3. **Almacén Relacional 3FN en memoria/localStorage (`createInitialRelationalSeed`)**: semilla exacta de las 14 tablas para disponibilidad continua en pruebas o modo offline.

---

## 4. APIs e Integraciones Externas

### 4.1 Integración con Google Gemini API y Motor Híbrido PIPO (`server/ai/ollamaClient.js`)

El asistente pedagógico **PIPO** utiliza un motor híbrido encapsulado en `server/ai/ollamaClient.js`:

1. **Proveedor Primario en Nube — Google Gemini API** (activo cuando existe `GEMINI_API_KEY` o `GOOGLE_API_KEY`):
   - **Cadena de modelos candidatos**: antepone `GEMINI_MODEL` (descartando modelos obsoletos `^gemini-(1\.|2\.)`) seguido de `['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']`.
   - **Endpoint principal — Interactions API**: `POST https://generativelanguage.googleapis.com/v1beta/interactions` con headers `x-goog-api-key` y `Api-Revision: 2026-05-20`, enviando `model`, `store: false`, `system_instruction`, `input` y `response_format: { type: 'text', mime_type: 'application/json', schema: formatSchema }`.
   - **Cascada de resiliencia ante errores**:
     - Si el validador de esquema devuelve `HTTP 400`, reintenta contra `/v1beta/interactions` en modo JSON libre guiado por `system_instruction`.
     - Si la clave o modelo devuelve `404` o `400`, realiza *fallback* a la **API clásica `generateContent`** (`POST .../v1beta/models/{model}:generateContent` con `responseMimeType: 'application/json'` y `responseJsonSchema`), y si retorna `400` reintenta sin `responseJsonSchema`.
     - Si ocurre `401` o error de `API_KEY`, interrumpe el ciclo de modelos y reporta `upstreamStatus` sin exponer credenciales.
   - **Extracción y Parsing**: `extractInteractionOutputText()` soporta tanto `payload.output_text`, `payload.steps` (`type === 'model_output'`) como `payload.candidates[0].content.parts`, limpiando posibles bloques markdown en `parseModelJson()`.
   - **Timeout**: `25,000 ms` (`GEMINI_TIMEOUT_MS`).

2. **Proveedor Local de Respaldo — Ollama** (cuando no hay clave de Gemini):
   - Conecta con `${OLLAMA_URL}/api/tags`, `/api/generate` (warmup `keep_alive: '30m'`) y `/api/chat` (`temperature: 0.35`, `format: formatSchema`, timeout `90,000 ms`).
   - En entorno local, `ensureOllamaReady()` intenta iniciar `ollama serve` en segundo plano si no responde, haciendo polling hasta `12,000 ms`.

3. **Validación Estricta con Zod, Deduplicación y Caché (`askStructuredAi` + `aiCacheStore.js`)**:
   - `askOllama()` deduplica peticiones idénticas concurrentes en vuelo mediante el mapa `inflightRequests`.
   - `askStructuredAi()` valida la respuesta JSON del modelo contra esquemas **Zod v4** (`studentSchemas.js` y `teacherSchemas.js`). Si el proveedor falla o el esquema no valida, ejecuta automáticamente la función `fallback()` determinista para garantizar una respuesta estructurada y nunca romper la interfaz.
   - `aiCacheStore.js` implementa caché en dos capas: `Map` en memoria (máx. 250 entradas con purga por TTL) + persistencia en tabla `ia_cache_resultados` (vía `executePostgresQuery` o `supabaseClient`) indexada por `cacheKey` y `SHA-256` (`computeStableHash`) con TTLs de 10, 15, 20 o 60 minutos según el servicio.

### 4.2 Otras Integraciones Externas

- **Supabase Cloud (`@supabase/supabase-js`)**: API REST PostgREST para lectura y escritura sobre el esquema 3FN, caché de IA y expansión curricular desde cliente y servidor.
- **Have I Been Pwned (`api.pwnedpasswords.com/range/{prefix}`)**: consulta opcional (`HIBP_ONLINE_CHECK === 'true'`, timeout `2,000 ms`) mediante k-Anonymity SHA-1 de 5 caracteres en `server/auth/crypto.js`.
- **Nodemailer (`SMTP` / `Ethereal`)**: despacho de correos HTML/texto con token de recuperación en `server/auth/mailer.js`.
- **Google Fonts (`index.html`)**: carga de tipografías `Fredoka`, `Plus Jakarta Sans` y `JetBrains Mono`.

### 4.3 Catálogo Completo de Endpoints HTTP del Backend (44 Rutas)

#### A. Salud y Tutor IA PIPO (`server/ai/routes.js` — 11 rutas bajo `/api`)

| Método | Ruta | Datos recibidos | Procesamiento y Respuesta |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Query `?probe=1` opcional | Estado de PIPO (`ok`, `assistant: 'PIPO'`, `ollama`, `modelAvailable`, y `probe` en vivo si se solicita). |
| `POST` | `/api/ai/student-route` | `studentName`, `scores`, `progress`, `recentResults`, `missionCatalog` | Genera `summary`, hasta 2 `priorities` y hasta 3 `recommendedMissionIds` filtrados contra catálogo válido. |
| `POST` | `/api/ai/evaluate` | `skill`, `instruction`, `success`, `attempts`, `evidence` | Evalúa entrega acotando `score` (`80–100` si `success`, `0–65` si falla), `feedback` y `recommendation`. |
| `POST` | `/api/ai/teacher-insights` | `group`, `teacherFocus`, `studentRoster`, `submissions`, `assignedMissionIds`, `missionCatalog` | Agrega métricas por habilidad, analiza nómina y retorna `overview`, `studentClusters` (máx. 4), `focusSkills`, `nextSteps` y 3 `proposedExercises` normalizados sin repetir asignados. |
| `POST` | `/api/ai/coach` | `skill`, `language`, `challenge`, `instructions`, `success`, `attempts`, `codeOrBlocks`, `errorHint` | Retroalimentación inmediata post-ejercicio: `message` (máx. 320), `tip` (máx. 240), `strength` (máx. 60). |
| `POST` | `/api/ai/student/micro-challenge` | `missionId`, `skill`, `language`, `challengeTitle`, `codeOrBlocks`, `errorHint`, `attempts`, `forceRefresh` | Retorna micro-reto validado (`MicroChallengeOutputSchema`: `order-steps`, `fix-bug` o `fill-value`) con caché TTL 15m. |
| `POST` | `/api/ai/student/progressive-hint` | `level` (1..3), `missionId`, `skill`, `language`, `codeOrBlocks`, `errorHint`, `forceRefresh` | Retorna pista nivelada (`ProgressiveHintOutputSchema`): concepto (N1), `focusTarget` (N2) o `analogousExample` (N3) + `checkQuestion`. Caché TTL 20m. |
| `POST` | `/api/ai/student/cause-effect` | `missionId`, `skill`, `language`, `codeOrBlocks`, `errorHint`, `attempts`, `forceRefresh` | Retorna línea de tiempo (`CauseEffectOutputSchema`) de 2 a 6 pasos marcando `match`, `divergence` exacto (`divergenceStepNumber`) y `consequence`. Caché TTL 15m. |
| `POST` | `/api/ai/teacher/group-radar` | `group`, `studentRoster`, `submissions`, `forceRefresh` | Precalcula deterministamente el Top 3 de conceptos débiles, pide diagnóstico a Gemini, reconcilia conteos/porcentajes exactos (0 alucinación) y genera actividad de clase de 10 min (`GroupRadarOutputSchema`). Caché TTL 15m. |
| `POST` | `/api/ai/teacher/blockage-alerts` | `group`, `studentRoster`, `submissions`, `missionCatalog`, `forceRefresh` | Pre-filtra alumnos con bloqueos (`>=3` intentos, `>=2` fallos o `<65%`), sintetiza `blockageOneLiner` y `quickIntervention` (`BlockageAlertsOutputSchema`) reconciliando identidades. Caché TTL 10m. |
| `POST` | `/api/ai/teacher/exercise-variation` | `assignmentId`, `title`, `instructions`, `skill`, `templateId`, `missionId`, `level`, `group`, `variationSeed` | Genera variación equivalente (`ExerciseVariationOutputSchema`) preservando estrictamente `skill`, `templateId` y `missionId`. Caché TTL 60m. |

#### B. Seguridad Endurecida (`server/auth/routes.js` — 11 rutas bajo `/api/v1/auth`)

| Método | Ruta | Protecciones | Función |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/auth/csrf` | Pública | Emite cookie `__Host-csrf_token` y `{ csrfToken }`. |
| `POST` | `/api/v1/auth/register` | CSRF + Zod + Breached Check | Registro con Argon2id, rechazo de top 100k contraseñas filtradas y emisión de sesión. |
| `POST` | `/api/v1/auth/login` | CSRF + RateLimit + Argon2id | Verifica bloqueo progresivo, hash constante, emite cookies `HttpOnly` o reto `MFA_REQUIRED`. |
| `POST` | `/api/v1/auth/mfa/verify` | CSRF + Challenge 5 min | Verifica código TOTP de 6 dígitos (ventana ±1 paso) y abre sesión definitiva. |
| `POST` | `/api/v1/auth/mfa/setup` | CSRF + `requireAuth` | Genera secreto TOTP cifrado AES-256-GCM y 6 códigos de respaldo SHA-256. |
| `POST` | `/api/v1/auth/refresh` | CSRF + Refresh Cookie | Rota Refresh Token opaco; si detecta reúso de token revocado, revoca toda `token_family_id`. |
| `POST` | `/api/v1/auth/logout` | CSRF | Revoca sesión por refresh token, invalida `sid` del Access JWT en memoria y limpia cookies (`204`). |
| `POST` | `/api/v1/auth/password-reset/request` | CSRF | Emite token `selector.verifier` (15m) sin enumerar correos y envía email vía Nodemailer. |
| `POST` | `/api/v1/auth/password-reset/confirm` | CSRF + Breached Check | Consume token único (bloqueo `FOR UPDATE`), actualiza clave y revoca todas las sesiones activas. |
| `GET` | `/api/v1/auth/me` | `requireAuth` (RS256 JWT) | Devuelve perfil del usuario autenticado y estado `totpEnabled`. |
| `GET` | `/api/v1/auth/oauth/:provider` | Pública (`google`, `github`, `microsoft`) | Genera `state` + `codeChallenge` (`S256`) para flujo OAuth2/OIDC PKCE. |

#### C. API RESTful 3FN e Informes Analíticos (`server/api/routes.js` — 22 rutas bajo `/api/v1`)

| Método | Ruta | Operación / Servicio (`src/services/`) |
| :--- | :--- | :--- |
| `GET` | `/api/v1/reports` | Consolida los 3 informes analíticos (`getAllAnalyticalReports`). |
| `GET` | `/api/v1/reports/at-risk-students` | Informe 1: alumnos con `HAVING AVG(puntuacion) < threshold` (`3.0` por defecto). |
| `GET` | `/api/v1/reports/high-retry-missions` | Informe 2: misiones ordenadas por `AVG(cantidad_intentos)` descendente. |
| `GET` | `/api/v1/reports/gamified-economy` | Informe 3: masa monetaria, XP, avatares desbloqueados e inversión en tienda (`LEFT JOIN`). |
| `POST` | `/api/v1/users` | Crea usuario con hash PBKDF2-SHA256 e inicializa `perfiles_gamificacion` e inventario. |
| `POST` | `/api/v1/users/login` | Autentica usuario validando hash PBKDF2/Argon2id en servidor. |
| `PATCH` | `/api/v1/users/password` | Actualiza `contrasena_hash` con PBKDF2-SHA256. |
| `DELETE` | `/api/v1/users/:id` | Borrado lógico (`activo = FALSE`) o físico (`?hard=1`). |
| `GET` | `/api/v1/students/:id/hud` | Devuelve XP, nivel, monedas, racha, avatar activo, inventario, insignias y diagnóstico. |
| `PATCH` | `/api/v1/students/:id/rewards` | Suma XP/monedas y registra misión completada/estrellas/evidencia. |
| `PATCH` | `/api/v1/students/:id/avatar` | Cambia `avatar_activo_id` en `perfiles_gamificacion`. |
| `GET` | `/api/v1/missions/map` | Lista mundos y misiones fusionadas con `progreso_misiones_usuario`. |
| `GET` | `/api/v1/store/catalog` | Lista catálogo de avatares con bandera booleana `desbloqueado`. |
| `POST` | `/api/v1/store/purchase` | Valida `saldo_monedas >= costo`, debita saldo, equipa y registra en `inventario_avatares_usuario`. |
| `POST` | `/api/v1/classrooms/:aulaId/enrollments` | Matricula estudiante en `matriculas_aula`. |
| `DELETE` | `/api/v1/classrooms/:aulaId/enrollments/:estudianteId` | Retira matrícula de `matriculas_aula` preservando notas históricas. |
| `GET` | `/api/v1/classrooms/:aulaId/ranking` | Informe 4: ranking del aula ordenado por XP y misiones completadas. |
| `POST` | `/api/v1/challenges` | Publica reto escolar en `retos_aula`. |
| `PUT` | `/api/v1/challenges/:id` | Edita título, instrucciones, habilidad, fecha límite o estado de un reto. |
| `DELETE` | `/api/v1/challenges/:id` | Elimina un reto escolar en `retos_aula`. |
| `POST` | `/api/v1/submissions` | Registra o actualiza entrega (`upsert` por `reto_id, estudiante_id`) en `entregas_retos`. |
| `PATCH` | `/api/v1/submissions/:id/grade` | Califica entrega (`0–100` / `0.00–5.00`) y guarda feedback IA y recomendación docente. |

---

## 5. Flujo Técnico y Modo de Trabajo del Sistema

### 5.1 Flujo de Datos Entre Capas y Política sin Doble Escritura

1. **Interfaz → Hooks → Repositorios (`src/features/`, `src/hooks/`, `src/data/`)**:
   - Los componentes React nunca llaman `fetch` ni acceden directamente a `localStorage` o `pg`. Delegan las acciones a hooks (`useAppSession`, `useClassroomState`, `useBlocklyWorkspace`, `useStudentAiTools`, `useTeacherAiUtilities`, `usePipoExerciseCoach`, `useAdaptiveRoute`, `useTeacherInsights`).
   - Los repositorios cliente (`httpClient.js` + `*Repository.js`) envían primero las mutaciones y lecturas analíticas a **Tier 2** (`/api/v1/*` o `/api/ai/*`).
2. **Prevención de Doble Escritura y Cascada de Resiliencia**:
   - En operaciones como `syncMissionSuccess`, `syncAvatarPurchase`, `syncAvatarSelection`, `setStudentCourseEnrollment`, `createClassroomAssignmentInSupabase`, `syncAssignmentSubmissionInSupabase`, `updateClassroomAssignmentInSupabase`, `deleteClassroomAssignmentInSupabase` y `gradeSubmissionInSupabase`: si Tier 2 confirma (`apiRes?.httpOk && apiRes?.data?.ok`), el repositorio retorna de inmediato sin volver a escribir en Supabase desde el navegador.
   - Si Tier 2 no está disponible o no confirmó persistencia remota (p. ej. modo Serverless sin `DATABASE_URL`), cae al cliente Supabase del navegador (`supabaseClient.js`, sujeto a RLS) y finalmente preserva el estado en `storageStore.js` (`localStorage`) para operar offline sin pérdida de datos.
3. **Resolución en Capa 2 Servidor (`src/services/*`)**:
   - Cada servicio intenta ejecutar primero contra `pg.Pool` (`executePostgresQuery`), luego contra `supabaseClient` y por último sobre `getRelationalStore()` (estructura 3FN en memoria / `localStorage` con semilla de las 14 tablas).

### 5.2 Manejo de Estados y Aislamiento por Perfil de Usuario

- **`useAppSession.js` + `storageStore.js`**:
  - Indexa el estado gamificado de cada estudiante bajo la clave `codekids-user-profiles-v1` usando `getUserProfileKey(user)` (`email:<correo>` o `id:<id>`), evitando que dos cuentas diferentes en un mismo navegador mezclen XP, monedas, avatares o misiones completadas.
  - Al iniciar sesión (`enter(user)`), hidrata primero el perfil local del usuario, consulta los datos del aula (`refreshClassroomData`) y luego sincroniza desde `/api/v1/students/:id/hud` + Supabase (`loadStudentFromSupabase`), fusionando avances con `mergeRemoteStudentProfile()` (`Math.max` para XP/monedas/racha y unión de conjuntos para avatares y misiones).
  - La compra de avatares (`buyAvatar`) aplica actualización optimista en UI con **reversión automática** si Tier 2 o Supabase rechazan la transacción por saldo insuficiente.
- **`usePortalNavigation.js` y `Header.jsx`**:
  - Coordina 4 pestañas por rol (Landing: `overview`, `methodology`, `worlds`, `community`; Estudiante: `overview`, `learn`, `labs`, `progress`; Docente: `overview`, `courses`, `assignments`, `analytics`) y construye breadcrumbs dinámicos (`ViewSubnav.jsx`). En viewports `<= 833px`, `Header.jsx` renderiza una única barra de navegación inferior mediante `createPortal(..., document.body)`.

### 5.3 Validaciones, Motores de Ejecución y Control de Errores

- **Motor Blockly (`blocklyConfig.js` + `gridPhysics.js` + `useBlocklyWorkspace.js`)**:
  - Compila los bloques conectados al bloque raíz inamovible `ck_start` en una cola de pasos sobre una grilla 3×3 (`BLOCKLY_MAX_BLOCKS = 32`, `BLOCKLY_MAX_STEPS = 24`), detectando muros (`isBlockedAhead`), límites del tablero y uso obligatorio de `ck_repeat` o `ck_if_wall`. Soporta ejecución continua, paso a paso, pausa y limpieza segura de temporizadores (`timersRef`, `cancelledRef`) al desmontar o cambiar de misión.
- **Motor Python (`pythonGridEngine.js` + `expansionCatalog.js`)**:
  - En las 3 etapas iniciales de grilla, valida que no existan tabulaciones (`\t`), exige múltiplos de 4 espacios y dos puntos (`:`), interpreta `for ... in range(1..10):`, `if hay_pared():`, `avanzar()`, `girar_derecha()` y `girar_izquierda()` con un límite de 40 pasos.
  - En las 3 etapas avanzadas de expansión (`compileEducationalPython`), une sentencias multilínea (diccionarios/listas), transpila expresiones educativas de Python (`.append`, `.get`, comparaciones encadenadas, `in`/`not in`, `and`/`or`/`not`, `True`/`False`/`None`) a JavaScript en modo estricto (`"use strict"`) verificando tokens requeridos y casos de prueba (`entrada` vs `esperado`).
- **Motores HTML5 y JavaScript (`expansionCatalog.js` + `hologramPreview.js`)**:
  - **HTML5**: proyecta el código del estudiante dentro de un `<iframe sandbox="" srcDoc={...}>` (aislado sin ejecución de scripts) estilizado dinámicamente según el tema activo (`dark`/`light`) y valida etiquetas obligatorias y reglas CSS con `DOMParser` (`selectores_dom`, `cantidad`, `texto_exacto`, `contiene_texto`).
  - **JavaScript**: verifica `tokens_requeridos` ignorando comentarios, evalúa la función objetivo mediante `new Function('"use strict"; ...')` y ejecuta la batería de `casos_prueba` comparando JSON serializado.
- **Control de Cancelación y Errores de Red / IA**:
  - Todos los hooks de IA (`useAdaptiveRoute`, `usePipoExerciseCoach`, `useStudentAiTools`, `useTeacherInsights`, `useTeacherAiUtilities`) utilizan `AbortController` para cancelar solicitudes obsoletas al cambiar de misión, curso o desmontar el componente.
  - Si el backend de IA falla o no hay red, cada hook y servicio posee un fallback determinista en servidor o cliente para mantener la experiencia educativa operativa sin pantallas rotas.
  - Las validaciones de IDs hacia PostgreSQL usan `parsePositiveIntId()` (`src/data/seedData.js`) restringido a enteros positivos `INT4` (`<= 2,147,483,647`), y los routers Express responden con códigos HTTP semánticos (`400`, `401`, `403`, `409`, `413`, `429`, `500`, `503`, `504`) sin filtrar detalles internos fuera de desarrollo.
