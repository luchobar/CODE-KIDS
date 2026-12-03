# Inventario Total del Proyecto CodeKids (Estado al 100%)

> **Propósito del documento:** Inventario factual y exhaustivo del estado final (100%) de **CodeKids**, verificable directamente en el código fuente, esquemas SQL, suites de prueba y registro cronológico `git log`. Sirve como complemento directo a la documentación generada hasta la implementación de Supabase (~70%), detallando tanto la plataforma completa en operación como todo lo construido posteriormente hasta el cierre del proyecto.

---

## 1. Qué es el Proyecto y Qué Resuelve

### 1.1 Descripción del Producto Final
**CodeKids** es una plataforma web educativa EdTech STEAM gamificada dirigida a niños y jóvenes de **8 a 15 años** (contexto académico: Universidad Francisco de Paula Santander Ocaña, 2026). Resuelve el aprendizaje progresivo del pensamiento computacional, la lógica de programación visual por bloques (**Google Blockly**) y la transición hacia lenguajes de código escrito (**Python**, **HTML5** y **JavaScript**), combinando laboratorios interactivos ejecutables en el navegador, diagnóstico inicial, micro-aprendizaje, economía gamificada e inteligencia artificial aplicada (**PIPO**).

Adicionalmente, resuelve la gestión escolar para docentes mediante cursos con códigos de acceso, matrícula de estudiantes, creación y asignación de retos interactivos, calificación asistida y manual, alertas tempranas de bloqueo académico, radar de brechas grupales y reportes analíticos de rendimiento.

### 1.2 Roles de Usuario en la Plataforma

| Rol | Identificador en Código / BD | Ámbito de Acceso | Capacidades Principales Operativas |
| :--- | :--- | :--- | :--- |
| **Visitante / Público** | `!user` (sin sesión) | Portal público y autenticación | Explorar la página de presentación (`PresentationLanding.jsx`) con 4 secciones (`overview`, `methodology`, `worlds`, `community`), consultar preguntas frecuentes pedagógicas, iniciar sesión, registrarse como estudiante o docente y solicitar restablecimiento de contraseña (`LoginView.jsx`). |
| **Estudiante** | `estudiante` / `student` | Portal Explorador (`StudentDashboard.jsx`) | Realizar diagnóstico adaptativo inicial, explorar 8 módulos de micro-aprendizaje STEAM, consultar glosario de 12 términos, resolver 22 misiones en 7 mundos (Blockly, Python, HTML5 y JavaScript), completar retos asignados por su docente, ganar XP, monedas, rachas diarias e insignias, comprar avatares en la tienda y utilizar 5 herramientas de IA tutora (**PIPO**). |
| **Docente** | `docente` / `teacher` | Consola Docente (`TeacherDashboard.jsx`) | Crear y administrar cursos (ej. `5° A`, `6° B`), gestionar matrícula de estudiantes, crear/editar/publicar retos vinculados a misiones reales, revisar y calificar entregas (`0–100%` / `0.00–5.00`), consultar alertas tempranas de alumnos bloqueados, generar radar de debilidades del grupo con actividad presencial, crear variantes narrativas de ejercicios con IA, recibir insights y recomendaciones con enfoque personalizado y consultar reportes analíticos de curso. |
| **Administrador** | `admin` (`roles.id = 3`, `rol_admin`) | Capa SQL / RLS y servicios (`reports.service.js`) | Rol contemplado en la base de datos (`sql/02_roles_and_rls.sql`), cuenta semilla (`admin@codekids.edu.co`, "Admin Laura") y consultas de economía de plataforma (`reports.service.js`), con privilegios administrativos de BD; el formulario público de registro (`RegisterFields.jsx`) expone únicamente los roles `student` y `teacher`. |

---

## 2. Todo lo que se Implementó (Módulo por Módulo)

### 2.1 Portal Público, Autenticación y Navegación Principal

| Módulo / Archivo | Tipo | Qué Implementa al 100% |
| :--- | :--- | :--- |
| `src/features/landing/PresentationLanding.jsx`, `LandingSections.jsx`, `LandingFaqPedagogy.jsx` | Vista pública | Presentación institucional y funcional dividida en 4 vistas (`overview`, `methodology`, `worlds`, `community`) e integración de las 4 preguntas frecuentes pedagógicas (`LANDING_FAQ_PEDAGOGY`). |
| `src/features/auth/LoginView.jsx`, `RegisterFields.jsx`, `AuthCurriculumPreview.jsx` | Autenticación UI | Formulario unificado de inicio de sesión, registro (`student` y `teacher`), restablecimiento de contraseña y vista previa del currículo antes de ingresar. |
| `src/components/layout/Header.jsx`, `Footer.jsx`, `ViewSubnav.jsx`, `Glyphs.jsx`, `StatCard.jsx` | Layout y navegación | Barra superior única con estado de sesión (rol, avatar, nivel, XP, monedas, racha), subnavegación en 4 pestañas por rol (`usePortalNavigation`), barra inferior móvil unificada en viewports `<= 833px` renderizada vía `createPortal`, tarjetas de métricas e iconografía SVG (`Glyphs.jsx`). |
| `src/components/layout/AccessibilityMenu.jsx`, `src/hooks/useAccessibility.js`, `src/hooks/useAudioEffects.js` | Accesibilidad y audio | Selector de tema (`dark` / `light`), escala tipográfica (`normal`, `lg`, `xl`), modo de alto contraste (`highContrast`), reducción de movimiento (`reducedMotion`) y síntesis de efectos sonoros mediante Web Audio API (`playSnapTone` al conectar bloques y `playSfx('win' \| 'try')`). |

### 2.2 Portal Explorador (Estudiante) y Evaluación Diagnóstica

| Módulo / Archivo | Tipo | Qué Implementa al 100% |
| :--- | :--- | :--- |
| `src/features/student/StudentDashboard.jsx` | Contenedor del rol | Organiza la experiencia del estudiante en 4 pestañas: `overview` (Resumen), `learn` (Módulos y Mundos), `labs` (Práctica y Retos) y `progress` (Progreso y Glosario), además de abrir el modal de tienda y retos escolares. |
| `src/features/student/StudentOverviewTab.jsx` | Pestaña Resumen | Muestra estado actual del explorador, tarjeta de ruta adaptativa personalizada por PIPO (`useAdaptiveRoute`), acceso rápido a la siguiente misión recomendada, diagnóstico y retos pendientes. |
| `src/features/student/StudentLearnTab.jsx`, `WorldMapSection.jsx` | Pestaña Módulos y Mundos | Reúne las 8 cápsulas de micro-aprendizaje (`MicroLearningPanel`) y el mapa visual interactivo de los **7 mundos y 22 misiones** con indicadores de completado y recompensas de XP/monedas. |
| `src/features/student/StudentLabsTab.jsx`, `StudentPractice.jsx`, `InteractiveExercise.jsx` | Pestaña Práctica y Retos | Centraliza el laboratorio libre y la lista de misiones/retos prácticos (`StudentAssignmentsSection`) filtrables por lenguaje/mundo, conectando con el espacio de ejecución correspondiente. |
| `src/features/student/StudentProgressTab.jsx`, `StudentProfilePanel.jsx` | Pestaña Progreso y Glosario | Visualiza nivel (`Math.floor(points / 100) + 1`), puntos XP, monedas, racha diaria (`progressStreak`), puntajes por habilidad, insignias desbloqueadas (`computeEarnedBadges`) y el glosario STEAM interactivo filtrable (`Todos`, `Lógica`, `Bloques`, `Python`, `Web`) con búsqueda por texto. |
| `src/features/student/AssessmentView.jsx`, `ResultView.jsx` | Diagnóstico inicial | Cuestionario interactivo de 4 preguntas (`Secuencias`, `Bucles`, `Condicionales`, `Descomposición`) con pantalla de resultados (`ResultView`), cálculo de `lastScore`, actualización acotada de habilidades y otorgamiento de XP. |
| `src/features/student/StudentAssignmentsSection.jsx`, `StudentAssignmentModal.jsx` | Retos escolares | Listado de actividades asignadas por el docente y modal de trabajo/entrega (`StudentAssignmentModal.jsx`) que permite resolver misiones vinculadas o enviar evidencias y consultar la evaluación de PIPO y la nota docente. |
| `src/features/student/AvatarShopModal.jsx` | Tienda de gamificación | Catálogo de avatares interactivo con 5 avatares comprables (`dragon` 30 monedas, `cat` 30, `robot` 40, `fox` 50, `unicorn` 60) más el inicial `astronaut` (0), con verificación de saldo, persistencia en BD y reversión en caso de fallo. |

### 2.3 Motores de Ejecución y Currículo Completo (7 Mundos, 22 Misiones)

Los tres entornos de ejecución en navegador operan a través de `src/components/ui/MissionWorkspaceShell.jsx`, `RobotGridStage.jsx`, `BlocklyBriefingPanel.jsx`, `FormattedInstructions.jsx` y `ContextualTooltip.jsx`:

1. **`src/BlocklyMission.jsx` + `src/engines/blocklyConfig.js` + `src/engines/gridPhysics.js` + `src/hooks/useBlocklyWorkspace.js` + `src/blocklyChallenges.js`:**
   - Editor visual basado en **Google Blockly** con soporte táctil móvil completo (`ResizeObserver`, `svgResize`, toolbox y controles de zoom adaptados).
   - Simulador paso a paso sobre tablero de rejilla (`gridPhysics.js`), verificación de colisiones/metas, bloques personalizados (`ck_repeat`, `ck_if_wall`) y carga automática de programas con errores intencionales (`seedProgram`) en las misiones de depuración.
2. **`src/PythonMission.jsx` + `src/engines/pythonGridEngine.js`:**
   - Editor de código Python en el navegador con dos modalidades: tablero de movimiento 3×3 (secuencia, bucles y condicionales) y pruebas unitarias en memoria para funciones de Python (`calcular_escudo`, `filtrar_senales`, `energia_total`).
3. **`src/CodeWorldLab.jsx` + `src/engines/hologramPreview.js` + `src/expansionCatalog.js` + `src/hooks/useCodeSnippetEditor.js` + `supabase_expansion_payload.json`:**
   - Laboratorio multi-lenguaje para **Python avanzado**, **HTML5** (previsualización segura mediante `iframe` con `sandbox=""` y validación estructural por `DOMParser`) y **JavaScript** (ejecución de pruebas unitarias sobre funciones creadas por el estudiante).

#### Inventario Completo de los 7 Mundos y 22 Misiones

| Mundo | Enfoque / Motor | ID de Misión | Nombre / Concepto | Recompensa XP / Monedas |
| :--- | :--- | :--- | :--- | :--- |
| **Mundo 1: El Bosque de las Secuencias** | Secuencias (Blockly) | `sequence-forest` | *El bosque* / *El viaje del robot* | +10 XP / +10 monedas |
| **Mundo 1: El Bosque de las Secuencias** | Secuencias (Blockly) | `sequence-city` | *La ciudad* / *Cruza la ciudad* | +10 XP / +10 monedas |
| **Mundo 1: El Bosque de las Secuencias** | Secuencias (Blockly) | `sequence-moon` | *La luna* / *Ruta lunar* | +15 XP / +15 monedas |
| **Mundo 2: La Isla de los Bucles** | Bucles (`ck_repeat`, Blockly) | `loop-bridge` | *El puente* | +10 XP / +10 monedas |
| **Mundo 2: La Isla de los Bucles** | Bucles (`ck_repeat`, Blockly) | `loop-zigzag` | *El zigzag* | +15 XP / +10 monedas |
| **Mundo 2: La Isla de los Bucles** | Bucles (`ck_repeat`, Blockly) | `loop-garden` | *El jardín* | +20 XP / +15 monedas |
| **Mundo 3: La Cueva de las Decisiones** | Condicionales (`ck_if_wall`, Blockly) | `condition-detour` | *El desvío* | +15 XP / +10 monedas |
| **Mundo 3: La Cueva de las Decisiones** | Condicionales (`ck_if_wall`, Blockly) | `condition-cave` | *La galería* | +15 XP / +15 monedas |
| **Mundo 3: La Cueva de las Decisiones** | Condicionales (`ck_if_wall`, Blockly) | `condition-river` | *El canal* | +20 XP / +20 monedas |
| **Mundo 4: Estación de Funciones y Depuración** | Funciones / Depuración (`seedProgram`, Blockly) | `debug-sequence` | *El giro equivocado* | +15 XP / +15 monedas |
| **Mundo 4: Estación de Funciones y Depuración** | Funciones / Depuración (`seedProgram`, Blockly) | `debug-loop` | *La repetición incompleta* | +20 XP / +15 monedas |
| **Mundo 4: Estación de Funciones y Depuración** | Funciones / Depuración (`seedProgram`, Blockly) | `debug-condition` | *La decisión invertida* | +25 XP / +20 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Tablero 3×3 | `python-sequence` | Secuencias en Python | +15 XP / +10 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Tablero 3×3 | `python-loop` | Bucles en Python | +20 XP / +15 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Tablero 3×3 | `python-condition` | Condicionales en Python | +25 XP / +15 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Funciones (`CodeWorldLab`) | `py-protocolo-escudo-cuantico` | Función `calcular_escudo` | +45 XP / +30 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Funciones (`CodeWorldLab`) | `py-radar-senales-corruptas` | Función `filtrar_senales` | +55 XP / +35 monedas |
| **Mundo 5: Laboratorio de Código Python** | Python — Funciones (`CodeWorldLab`) | `py-nucleo-decodificador-estelar` | Función `energia_total` (diccionario `catalogo`) | +70 XP / +45 monedas |
| **Mundo 6: Ciudadela HTML** | HTML5 (`DOMParser` + `iframe sandbox=""`) | `html-faro-holografico` | Estructura `<header>`, `<h1>`, `<p>`, `<strong>` | +25 XP / +15 monedas |
| **Mundo 6: Ciudadela HTML** | HTML5 (`DOMParser` + `iframe sandbox=""`) | `html-portal-suministros` | `<section>`, `<ul>`, 3 `<li>` y `<a href="#lanzamiento">` | +35 XP / +20 monedas |
| **Mundo 7: Neo-Tokio JavaScript** | JavaScript — Pruebas unitarias | `js-neones-shibuya` | Función `activarNeones` (template literals) | +30 XP / +20 monedas |
| **Mundo 7: Neo-Tokio JavaScript** | JavaScript — Pruebas unitarias | `js-dron-mensajero` | Función `decidirVuelo` (condicionales anidados) | +40 XP / +25 monedas *(en `gamificationCatalog.js` figura fallback de +45 XP)* |

### 2.4 Contenido Pedagógico Estructurado

- **8 Cápsulas de Micro-Aprendizaje** (`src/data/pedagogicalModules.js` + `src/components/ui/MicroLearningPanel.jsx`): cubren `Secuencias`, `Bucles`, `Condicionales`, `Funciones`, `Python`, `HTML5`, `JavaScript` y `Descomposición`. Cada cápsula incluye pilares conceptuales (`¿Qué es?`, `¿Por qué importa?`, `En escenarios reales`), guía paso a paso de 3 etapas con snippets de ejemplo y 3 pestañas de consulta (`Conceptos Clave`, `Tips de Estudio`, `Errores Comunes`).
- **Glosario STEAM** (`src/data/pedagogicalGlossary.js`): **12 términos** filtrables por categoría (`Todos`, `Lógica`, `Bloques`, `Python`, `Web`) con búsqueda de texto, analogía cotidiana y ejemplo práctico.
- **Ayudas Contextuales e Instrucción** (`src/data/pedagogicalGlossary.js`): **7** `WORKSPACE_TOOLTIPS` dentro de los laboratorios, **4** `DIAGNOSTIC_PEDAGOGY` en el diagnóstico, **3** `TEACHER_PEDAGOGICAL_GUIDES` (`TeacherPedagogyGuide.jsx`) y **4** `LANDING_FAQ_PEDAGOGY`.

### 2.5 Consola Docente y Analítica Escolar

| Módulo / Archivo | Pestaña / Rol | Qué Implementa al 100% |
| :--- | :--- | :--- |
| `src/features/teacher/TeacherDashboard.jsx`, `TeacherPedagogyGuide.jsx` | Contenedor del rol | Consola docente dividida en 4 pestañas (`overview` Resumen y Grupo, `courses` Cursos y Matrícula, `assignments` Retos y Entregas, `analytics` Analítica e IA), con selector de curso activo, métricas resumidas y guía metodológica. |
| `src/features/teacher/CreateCourseCard.jsx`, `StudentDirectoryCard.jsx` | Pestaña Cursos y Matrícula | Creación y consulta de cursos escolares con código único, visualización del directorio de estudiantes matriculados y gestión de incorporación de alumnos. |
| `src/features/teacher/CreateAssignmentPanel.jsx`, `AssignmentResultsPanel.jsx`, `ExerciseVariationPreview.jsx` | Pestaña Retos y Entregas | Creación, edición y eliminación de retos vinculados a misiones y habilidades, vista previa y publicación de variantes narrativas generadas por IA, bandeja de entregas por alumno y calificación manual (`0–100%` / `0.00–5.00`) con retroalimentación docente. |
| `src/features/teacher/TeacherAiInsightsPanel.jsx`, `GroupWeaknessRadarCard.jsx`, `StudentBlockageAlertsCard.jsx`, `SqlAnalyticalReportsPanel.jsx` | Pestaña Analítica e IA | Panel integral con recomendaciones e insights IA bajo consulta o enfoque personalizado (`teacherFocus` + 4 chips rápidos), radar Top 3 de brechas del grupo con dinámica presencial de 10 minutos, alertas tempranas de alumnos con riesgo o bloqueo, botón de refuerzo precargado y reportes analíticos consolidados del curso sin jerga técnica expuesta en la UI. |

### 2.6 Componentes de IA Tutora (Estudiante)

- `src/components/ui/PipoCoachCard.jsx` + `src/hooks/usePipoExerciseCoach.js`: tarjeta de acompañamiento inmediato post-intento en todos los motores.
- `src/components/ui/ProgressiveHintStepper.jsx` + `src/hooks/useStudentAiTools.js`: selector paso a paso de pistas en 3 niveles de profundidad sin entregar la solución literal de inmediato.
- `src/components/ui/MicroChallengeCard.jsx`: reto relámpago interactivo de 30–60 segundos verificable directamente en pantalla (`order-steps`, `fix-bug` con `bugLineIndex` y `fill-value`).
- `src/components/ui/CauseEffectComparator.jsx`: comparador visual de línea de tiempo («Lo que pasó vs. Lo que debía pasar») resaltando coincidencia, punto exacto de divergencia y consecuencia.

### 2.7 Capa de Datos, Servicios, Seguridad y Pruebas Automatizadas

- **Repositorios cliente (`src/data/`):** `httpClient.js`, `supabaseClient.js`, `storageStore.js`, `authRepository.js`, `studentRepository.js`, `classroomRepository.js`, `assignmentsRepository.js`, `reportsRepository.js`, `aiRepository.js`, `expansionRepository.js`, `classroomStats.js`, `seedData.js`.
- **Reglas de dominio y estado (`src/domain/`, `src/hooks/`):** `gamificationCatalog.js`, `progressRules.js`, `useAppSession.js`, `useClassroomState.js`, `usePortalNavigation.js`, `useTeacherInsights.js`, `useTeacherAiUtilities.js`.
- **Servicios de negocio (`src/services/`):** `db.client.js`, `password.util.js`, `users.service.js`, `classroom.service.js`, `gamification.service.js`, `reports.service.js`.
- **Rutas Backend (44 endpoints HTTP totales):**
  - `server/ai/routes.js`: **11** rutas (10 utilidades/diagnóstico IA + estado/salud).
  - `server/auth/routes.js`: **11** rutas de autenticación segura, tokens/cookies, recuperación y control de sesión (`crypto.js`, `middleware.js`, `mailer.js`, `store.js`).
  - `server/api/routes.js`: **22** rutas RESTful `/api/v1/*` para CRUD de usuarios, cursos, matrículas, retos, entregas, tienda y reportes analíticos.
- **Esquema de Base de Datos (Supabase / PostgreSQL):**
  - **14** tablas nucleares normalizadas en 3FN (`sql/01_schema_13_tables.sql`) + **1** tabla de caché persistente de IA `ia_cache_resultados` (`sql/06_ai_cache_table.sql`) = **15** tablas de aplicación, más **5** tablas dedicadas de autenticación (`server/auth/schema.sql`).
  - Roles de BD, Row Level Security (RLS) y Column-Level Security (`sql/02_roles_and_rls.sql`), semillas (`sql/03_seed_data.sql`), consultas analíticas (`sql/04_analytical_queries.sql`) y script de respaldo (`sql/05_backup_command.sh`, `sql/backup.sql`).
- **Verificación automatizada:** **18 de 18 pruebas aprobadas** en 3 suites ejecutadas con `node --test`:
  - `server/auth/__tests__/auth.security.test.js`: 8 pruebas de seguridad en autenticación.
  - `server/api/__tests__/crud_and_reports.test.js`: 4 pruebas CRUD y reportes analíticos.
  - `server/ai/__tests__/ai_utilities.test.js`: 6 pruebas de utilidades IA y validación de esquemas.

---

## 3. Integraciones Funcionales y Automatizaciones

### 3.1 Catálogo Completo de Capacidades de Inteligencia Artificial (PIPO / Gemini)

Toda la capa de IA opera desde el backend (`server/ai/ollamaClient.js`, `prompts.js`, `aiCacheStore.js`, `aiStudentService.js`, `aiTeacherService.js`) conectándose a **Google Gemini API** (con esquema estricto validado mediante **Zod** en `studentSchemas.js` y `teacherSchemas.js`), persistiendo respuestas en `ia_cache_resultados` y contando con respaldos heurísticos deterministas cuando hay restricciones o errores externos.

| # | Endpoint (`server/ai/routes.js`) | Rol Usuario | Qué Hace Exactamente | Caché / Restricciones / Salida |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `POST /api/ai/student-route` | Estudiante | Analiza puntajes de habilidades, misiones completadas e historial de entregas del estudiante. | Prioriza máximo **2 habilidades** y recomienda hasta **3 misiones** no completadas en orden pedagógico. |
| **2** | `POST /api/ai/coach` | Estudiante | Evalúa inmediatamente el resultado de un intento en Blockly, Python, HTML5 o JavaScript. | Devuelve retroalimentación estructurada con `message`, `tip` práctico y `strength` detectada. |
| **3** | `POST /api/ai/student/progressive-hint` | Estudiante | Genera una guía graduada en **3 niveles** sobre el error actual del código o bloques del estudiante. | **N1:** concepto clave; **N2:** `focusTarget` (línea, bloque o punto de fallo); **N3:** `analogousExample` + `checkQuestion`. Caché servidor TTL **20 min** + caché de sesión. |
| **4** | `POST /api/ai/student/micro-challenge` | Estudiante | Crea un mini-ejercicio interactivo de **30 a 60 segundos** enfocado en la falencia exacta detectada en el intento. | Tres formatos validados: `order-steps`, `fix-bug` (con `bugLineIndex`) y `fill-value`, evaluables dentro del lab. Caché servidor TTL **15 min**. |
| **5** | `POST /api/ai/student/cause-effect` | Estudiante | Contrasta la traza o resultado obtenido contra el comportamiento esperado en una línea de tiempo de **2 a 6 pasos**. | Señala cada paso (`match` / divergencia), identifica `divergenceStepNumber` exacto y explica `consequence`. Caché servidor TTL **15 min**. |
| **6** | `POST /api/ai/evaluate` | Estudiante / Docente | Califica una entrega vinculada a un reto escolar asignado por el docente. | Acota automáticamente `score` entre **80–100** si `success` es verdadero o **0–65** si falla; genera `feedback` para el alumno y `recommendation` para el docente (con fallback `evaluateWorkFallback` en `progressRules.js`). |
| **7** | `POST /api/ai/teacher-insights` | Docente | Analiza el grupo activo considerando opcionalmente una consulta o enfoque ingresado por el docente (`teacherFocus` o 4 chips rápidos). | Agrupa alumnos (`studentClusters`, máx. **4** clústeres), define `focusSkills`, `nextSteps` y propone **3 ejercicios no repetidos** asignables en 1 clic o editables. |
| **8** | `POST /api/ai/teacher/group-radar` | Docente | Detecta y cuantifica los **3 conceptos más débiles del grupo** y redacta una intervención presencial en aula. | Precalcula determinísticamente conteos y porcentajes reales del curso y reconcilia cifras exactas contra alucinaciones del modelo; produce actividad de **10 minutos** en **3 fases** cronometradas + pregunta de cierre. Caché TTL **15 min** (servidor) + **10 min** (`localStorage`). |
| **9** | `POST /api/ai/teacher/blockage-alerts` | Docente | Identifica estudiantes con riesgo o bloqueo académico sostenido y sugiere una acción concreta. | Reglas deterministas previas + síntesis IA: severidad `critica` / `preventiva`, `blockageOneLiner`, `quickIntervention`, botón «Preparar refuerzo» (precarga `CreateAssignmentPanel`) y descarte persistente en `localStorage`. Caché TTL **10 min** (servidor) + **5 min** (`localStorage`). |
| **10** | `POST /api/ai/teacher/exercise-variation` | Docente | Genera una variante narrativa equivalente de un reto o misión ya existente para evitar repetición o reforzar conceptos. | Preserva estrictamente `skill`, `templateId` y `missionId`, quedando lista para publicar directamente o editar. Caché servidor TTL **60 min**. |

### 3.2 Cálculos Deterministas y Evaluaciones Automáticas del Sistema

- **Cálculo de nivel y progreso (`progressRules.js`):**
  - Nivel del estudiante: `Math.floor(points / 100) + 1`.
  - Racha diaria (`progressStreak`): comparación de fecha local (`en-CA`) para incrementar o mantener racha al completar actividad diaria.
  - Desbloqueo automático de insignias en UI (`computeEarnedBadges`): `firstCode` (`>= 1` misión completada), `loopsMaster` (las 3 etapas de *La Isla de los Bucles*) y `logicSteel` (las 3 etapas de *La Cueva de las Decisiones*); además de `DEPURADOR_PRO` (`requisito_xp: 300`) en `catalogo_insignias`.
- **Evaluación diagnóstica inicial (`AssessmentView.jsx`, `useAppSession.js`):**
  - Evalúa 4 preguntas (una por habilidad: `Secuencias`, `Bucles`, `Condicionales`, `Descomposición`).
  - Suma `+12` puntos por acierto o resta `-8` por fallo sobre `scores` acotados estrictamente en el rango **`[25, 100]`**, otorga `correct * 10` XP y registra `lastScore` (% de acierto).
- **Evaluación determinista de entregas y código:**
  - En Blockly: simulación física sobre matriz con orientación, paredes, metas y conteo de pasos/bloques (`gridPhysics.js`).
  - En Python: motor de grilla 3×3 más batería de casos de prueba unitarios en `CodeWorldLab` (`calcular_escudo`, `filtrar_senales`, `energia_total`).
  - En HTML5: análisis sintáctico con `DOMParser` validando etiquetas, jerarquía y atributos obligatorios (`<header>`, `<h1>`, `<strong>`, `<section>`, `<ul>`, 3 `<li>`, `<a href="#lanzamiento">`) sin riesgo de scripts en `iframe sandbox=""`.
  - En JavaScript: ejecución controlada contra aserciones unitarias (`activarNeones`, `decidirVuelo`).
  - Respaldo de evaluación de retos: `evaluateWorkFallback` en `progressRules.js` acota puntuaciones en el rango `80–100` (aprobado) o `0–65` (con errores).
- **Reglas deterministas de alerta temprana docente (`StudentBlockageAlertsCard.jsx` / `aiTeacherService.js`):**
  - Criterio de inclusión en alertas: estudiante con **`>= 3` intentos**, **`>= 2` entregas fallidas** o promedio **`< 65%`**.
  - Clasificación de severidad: **`critica`** si acumula **`>= 4` intentos** o promedio **`< 55%`**; **`preventiva`** en el resto de casos que superen el umbral.
- **Reconciliación numérica en Radar Grupal (`GroupWeaknessRadarCard.jsx` / `aiTeacherService.js`):**
  - El Top 3 de brechas (conteos y porcentajes por habilidad) se calcula determinísticamente sobre los datos reales del curso antes de invocar al modelo y se sobreescribe en la respuesta final para garantizar 100% de exactitud numérica.
- **Validación económica de tienda (`AvatarShopModal.jsx`, `gamification.service.js`):**
  - Comprueba saldo suficiente de monedas antes de registrar compra, actualiza saldo/avatar en BD y revierte el estado en caso de rechazo o error.

---

## 4. Evolución y Cierre del Proyecto (Post-Supabase hasta el 100%)

Con base en el historial cronológico completo (`git log`) y los archivos actuales del repositorio, la evolución del proyecto se divide claramente en dos grandes etapas: la construcción inicial hasta la consolidación de la base de datos en Supabase (~0% al ~70%) y toda la ingeniería construida posteriormente hasta alcanzar el 100%.

### 4.1 Resumen Cronológico por Hitos Técnicos (del 0% al 100%)

| Rango de Commits | Fechas | Porcentaje Aproximado | Qué se Construyó en la Etapa |
| :--- | :--- | :--- | :--- |
| `1a4a8c6` → `8986a24` | 28 oct – 5 nov 2026 | **0% → ~70%** *(Base ya documentada en NotebookLM)* | Prototipo inicial monolítico, integración de `@supabase/supabase-js`, autenticación y perfilado básico, primer motor de ruta IA, paquete inicial de expansión multilenguaje, diseño y consolidación de las 14 tablas en 3FN en PostgreSQL/Supabase, roles/RLS, PBKDF2-HMAC-SHA256, servicios `src/services/*`, endpoints REST `/api/v1/*`, diagramas de BD y aislamiento por perfil. |
| `0c27435` → `bc3139d` | 24 nov – 2 dic 2026 | **~70% → 100%** *(Construido Post-Supabase)* | Modularización arquitectónica total en 3 capas, navegación multi-vista en 4 pestañas por rol, cápsulas pedagógicas y glosario, despliegue serverless en Vercel + Google Gemini API, coach en vivo, Blockly táctil y navegación móvil unificada, 6 utilidades nativas de IA con esquemas Zod y caché en BD, auditoría de limpieza, documentación técnica y pulido final de UX sin jerga de base de datos. |

### 4.2 Lo Construido Hasta Supabase (~0% al ~70%, 28 oct – 5 nov 2026)

1. **Fundación monolítica inicial (`1a4a8c6`, 28 oct 2026):** primer archivo concentrado `App.jsx`, primeras versiones de `BlocklyMission`, `PythonMission`, `server.js`, módulo `server/auth/`, maquetas HTML estáticas y esquema SQL preliminar.
2. **Conexión a Supabase y despliegue base (`da41daf`, `56dd7a9`, `e5174d4`, `a86396f`, `1a1fec4`, `fee84bb`, `bbde863`, `885c006`, 28–29 oct 2026):** incorporación de `@supabase/supabase-js`, archivo `vercel.json`, flujo real de login/registro contra Supabase, sanitización de URLs, primer endpoint `/api/ai/student-route` y ajustes iniciales de vista móvil.
3. **Identidad visual y expansión curricular (`82ebc12` → `00f1886`, 29 oct 2026):** logotipos oficiales, exploración/reversión de tema visual (`d218c48` / `0aeb0a5`), diseño mobile-first, `PresentationLanding`, creación de cursos/matrículas/actividades docentes en BD y paquete de expansión multilenguaje (`CodeWorldLab`, `expansionCatalog.js`, `supabase_expansion_payload.json`).
4. **Consolidación de Supabase 3FN, Seguridad y API v1 (`8010760` → `8986a24`, 4–5 nov 2026):**
   - Esquema normalizado de **14 tablas** en 3FN (`sql/01_schema_13_tables.sql` hasta `sql/05_backup_command.sh` y `sql/backup.sql`).
   - Seguridad en PostgreSQL mediante roles (`sql/02_roles_and_rls.sql`), RLS, seguridad a nivel de columna, hashing PBKDF2-HMAC-SHA256 y validación server-side de saldo en la tienda de avatares.
   - Capa de servicios (`src/services/*`) y endpoints `/api/v1/*`, eliminación de más de 25 archivos HTML/CSS/JS heredados, diagramas `modelo_relacional.svg` / `.pdf`, `descripcion_proyecto.docx` y aislamiento estricto del progreso por perfil (`8986a24`).

### 4.3 Todo lo Construido Después de Supabase hasta el 100% (24 nov – 2 dic 2026)

Esta fase completó la arquitectura profesional del producto, las experiencias pedagógicas completas, la capa completa de inteligencia artificial generativa con Gemini y el pulido final de interfaz:

1. **Desacoplamiento y Modularización en 3 Capas (`0c27435`, 24 nov 2026):**
   - Transformación masiva (85 archivos): se dividieron los archivos monolíticos (`App.jsx` de ~5,000 líneas, `Autonomous.css` de ~4,400 líneas, `supabase.js` de ~2,000 líneas y `server.js`) en capas limpias: `components/`, `data/`, `domain/`, `engines/`, `features/`, `hooks/`, `styles/` (14 hojas CSS modulares + `tokens.css`) y `server/ai/`.
   - Se estableció política de ausencia de doble escritura y aislamiento estricto entre código del navegador y módulos de Node.js.
2. **Rediseño Navegacional y Plataforma Pedagógica (`00604aa` y `8eb3f27`, 24 nov 2026):**
   - Migración de ambos portales hacia navegación estructurada de **4 pestañas por rol** mediante `usePortalNavigation` y `ViewSubnav`.
   - Implementación completa de las **8 cápsulas de micro-aprendizaje STEAM** (`MicroLearningPanel` + `pedagogicalModules.js`), glosario interactivo de 12 términos, 7 tooltips contextuales de laboratorio, guía pedagógica docente (`TeacherPedagogyGuide`) y FAQ pedagógicas en la landing (`pedagogicalGlossary.js`).
   - Unificación de la barra superior eliminando controles y estados duplicados.
3. **Despliegue Serverless en Vercel e Integración con Google Gemini (`de7b096` y `84047fd`, 24 nov 2026):**
   - Creación del punto de entrada Serverless `api/index.js` y enrutamiento en `vercel.json`.
   - Conexión oficial del motor de IA con **Google Gemini API** mediante `Interactions API`, respaldo automático con `generateContent` y manejo resiliente de respuestas HTTP 400.
4. **Tutoría IA en Vivo Post-Ejercicio y Limpieza Temporal (`1a9adaa`, 24 nov 2026):**
   - Implementación de **PIPO Coach** en tiempo real tras cada intento en los laboratorios (`PipoCoachCard`, `usePipoExerciseCoach`, `/api/ai/coach`).
   - Refinamiento de insights docentes con soporte de enfoque libre (`teacherFocus`) y agrupación en clústeres de estudiantes, más depuración de archivos temporales del repositorio (`Enlace_Video.txt`, `GUIA_DEMOSTRACION_SEGUNDO_PARCIAL.md`, PDF rúbrica).
5. **Experiencia Móvil Total y Blockly Táctil (`0340a13` y `c3aed9d`, 24 nov 2026):**
   - Adaptación táctil al 100% de Google Blockly en pantallas pequeñas mediante `ResizeObserver`, recálculo dinámico `svgResize`, toolbox y controles de zoom móviles.
   - Sustitución de barra móvil previa (`MobileBottomBar.jsx` eliminada) por una barra inferior unificada renderizada con `createPortal` dentro de `Header.jsx` para viewports `<= 833px`.
6. **Suite Completa de 6 Utilidades Nativas de IA + Caché Persistente + Documentación (`1639d89`, 2 dic 2026):**
   - Creación de la tabla adicional **`ia_cache_resultados`** (`sql/06_ai_cache_table.sql`) y el gestor `server/ai/aiCacheStore.js`.
   - Implementación de salidas estructuradas con **Gemini Structured Outputs + Zod** (`studentSchemas.js`, `teacherSchemas.js`) para 6 nuevas capacidades end-to-end:
     - **Estudiante:** Pistas Progresivas (`ProgressiveHintStepper.jsx`), Micro-Retos (`MicroChallengeCard.jsx`) y Comparador Causa-Efecto (`CauseEffectComparator.jsx`) gestionados por `useStudentAiTools.js`.
     - **Docente:** Radar de Brechas del Grupo (`GroupWeaknessRadarCard.jsx`), Alertas Tempranas de Bloqueo (`StudentBlockageAlertsCard.jsx`) y Generador de Variantes de Ejercicios (`ExerciseVariationPreview.jsx`) gestionados por `useTeacherAiUtilities.js` + `ai-utilities.css`.
   - Incorporación de **6 pruebas unitarias específicas** en `server/ai/__tests__/ai_utilities.test.js` (llevando la suite total a **18/18 pruebas aprobadas**).
   - Auditoría final de código muerto/obsoleto (eliminación de `src/supabase.js`, `src/Autonomous.css`, logotipos duplicados en `public/` y selectores CSS sin uso) y creación de la documentación base del repositorio (`docs/`, `HISTORIAL_Y_BITACORA.md`, `README.md`).
7. **Pulido Final de Experiencia Docente (`bc3139d`, 2 dic 2026):**
   - Limpieza de lenguaje y microcopys en toda la consola docente (`Header.jsx`, `TeacherDashboard.jsx`, `CreateCourseCard.jsx`, `StudentDirectoryCard.jsx`, `AssignmentResultsPanel.jsx` y `SqlAnalyticalReportsPanel.jsx`) para eliminar exposición de jerga técnica (`SQL`, `JOIN`, `GROUP BY`, `HAVING`, `3FN`, `BD`) frente al usuario final, completando el proyecto al 100%.
