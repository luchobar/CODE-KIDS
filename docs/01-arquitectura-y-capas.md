# 🏛️ 01. Arquitectura de Software y Separación por Capas

Este documento constituye la referencia arquitectónica oficial vigente de **CodeKids**. Describe la organización modular alcanzada tras la refactorización integral del sistema, las responsabilidades por capa, la estrategia de persistencia resiliente y las reglas de higiene técnica.

---

## 1. Arquitectura en 3 Capas (3-Tier Layered Architecture)

El proyecto desacopla estrictamente la interfaz de usuario, la lógica de negocio/motores y el acceso a datos:

### Capa 1 — Presentación (Frontend React 19 SPA Multi-Vista)
- **Punto de montaje y compositor:** `src/main.jsx` (importa directamente `./styles/index.css`) y `src/App.jsx`.
- **Componentes transversales (`src/components/`):**
  - `layout/`: `Header.jsx` (barra superior unificada + HUD contextual + barra inferior móvil única mediante portal), `Footer.jsx`, `AccessibilityMenu.jsx`, `Glyphs.jsx`, `StatCard.jsx`.
  - `ui/`: `MissionWorkspaceShell.jsx`, `RobotGridStage.jsx`, `BlocklyBriefingPanel.jsx`, `MicroLearningPanel.jsx`, `ContextualTooltip.jsx`, `FormattedInstructions.jsx`, `PipoCoachCard.jsx`, `ViewSubnav.jsx`.
- **Vistas por dominio (`src/features/` y laboratorios raíz):**
  - `landing/` + `PresentationLanding.jsx`: página institucional dividida en 4 vistas temáticas (*Inicio*, *Metodología*, *Mundos*, *Comunidad*).
  - `auth/`: `LoginView.jsx`, `RegisterFields.jsx`, `AuthCurriculumPreview.jsx`.
  - `student/`: `StudentDashboard.jsx` con 4 pestañas (*Resumen*, *Módulos y Mundos*, *Práctica y Retos*, *Progreso*), `WorldMapSection.jsx`, `AssessmentView.jsx`, `ResultView.jsx`, `AvatarShopModal.jsx`, `StudentAssignmentModal.jsx`, `InteractiveExercise.jsx`, `StudentPractice.jsx`.
  - `teacher/`: `TeacherDashboard.jsx` con 4 pestañas (*Resumen*, *Cursos*, *Actividades*, *Analítica SQL e IA*), `CreateCourseCard.jsx`, `StudentDirectoryCard.jsx`, `CreateAssignmentPanel.jsx`, `AssignmentResultsPanel.jsx`, `SqlAnalyticalReportsPanel.jsx`, `TeacherAiInsightsPanel.jsx`, `TeacherPedagogyGuide.jsx`.
  - **Laboratorios interactivos:** `src/BlocklyMission.jsx`, `src/PythonMission.jsx`, `src/CodeWorldLab.jsx`.
- **Sistema de estilos modular (`src/styles/`):**
  - `index.css` orquesta 13 hojas especializadas: `tokens.css`, `a11y.css`, `base.css`, `buttons.css`, `layout.css`, `navigation-views.css`, `pedagogy.css`, `auth.css`, `student.css`, `teacher.css`, `modals.css`, `workspace-shared.css` y `responsive.css` (complementadas por los estilos locales de cada laboratorio: `BlocklyMission.css`, `PythonMission.css`, `PresentationLanding.css`).
- **Regla de oro de Capa 1:** Los componentes JSX **jamás** ejecutan `fetch(...)` crudos, ni leen `localStorage` directamente, ni importan clientes de base de datos.

---

### Capa 2 — Lógica de Negocio, Motores y API (Hooks/Dominio + Express 5 / Serverless)
- **Dominio y motores en cliente (`src/domain/`, `src/engines/`, `src/hooks/`):**
  - `src/domain/`: `progressRules.js` (cálculo determinista de XP, niveles, rachas, aislamiento por usuario y heurísticas locales de respaldo) y `gamificationCatalog.js` (avatares, insignias y mundos base).
  - `src/engines/`: `gridPhysics.js` (física de cuadrícula y colisiones), `blocklyConfig.js` (bloques personalizados, generadores y extracción de evidencia), `pythonGridEngine.js` (intérprete educativo de Python con validación de sangría de 4 espacios) y `hologramPreview.js` (previsualización segura para HTML5 y JavaScript), junto con `src/expansionCatalog.js` y `src/blocklyChallenges.js`.
  - `src/hooks/`: `useAppSession.js`, `useClassroomState.js`, `usePortalNavigation.js`, `useAccessibility.js`, `useAdaptiveRoute.js`, `useTeacherInsights.js`, `usePipoExerciseCoach.js`, `useBlocklyWorkspace.js`, `useCodeSnippetEditor.js`, `useAudioEffects.js`.
- **Backend unificado (`server.js`, `api/index.js`, `server/`, `src/services/`):**
  - `server.js`: ensamblador HTTP/Express que unifica `/api/v1/auth/*`, `/api/v1/*` y `/api/*` (`health` + `ai`), exportando `{ handleApiRequest, ensureOllamaReady }` tanto para el middleware de Vite (`vite.config.js`) como para ejecución standalone (`npm run api`).
  - `api/index.js`: *entrypoint* Serverless para Vercel que delega todas las rutas `/api/*` a `handleApiRequest`.
  - `server/ai/`: cliente híbrido IA (`ollamaClient.js` con soporte prioritario para **Google Gemini** en la nube y respaldo local en **Ollama**), constructor de prompts estructurados (`prompts.js`) y router (`routes.js`).
  - `server/auth/`: microservicio de seguridad endurecida (`crypto.js`, `store.js`, `middleware.js`, `mailer.js`, `routes.js`, `schema.sql`).
  - `server/api/routes.js` + `src/services/`: controladores REST v1 y servicios de dominio (`users.service.js`, `gamification.service.js`, `classroom.service.js`, `reports.service.js`, `password.util.js`, `db.client.js`).

---

### Capa 3 — Acceso a Datos y Persistencia Resiliente
- **Repositorios del navegador (`src/data/`):**
  - `httpClient.js`: cliente HTTP centralizado hacia Tier 2 (`/api/v1/*`, `/api/v1/auth/*`, `/api/ai/*`).
  - `supabaseClient.js`: instancia única y sanitizada de `@supabase/supabase-js` para el cliente.
  - `storageStore.js`: encapsulación segura (`try/catch`) de `localStorage` con aislamiento de progreso por perfil de usuario.
  - Repositorios especializados: `authRepository.js`, `studentRepository.js`, `classroomRepository.js`, `assignmentsRepository.js`, `reportsRepository.js`, `expansionRepository.js`, apoyados en `classroomStats.js`, `seedData.js`, `landingContent.js`, `pedagogicalModules.js` y `pedagogicalGlossary.js`.
- **Base de datos relacional (`sql/`):** PostgreSQL 16+ en Supabase con 14 tablas en 3FN, triggers PL/pgSQL, roles de motor y políticas Row Level Security (RLS).

---

## 2. Política de Persistencia y Prevención de Doble Escritura

1. **Prioridad Tier 2 (`/api/v1/*`):** Toda operación de escritura desde el cliente consulta primero el backend Express/Serverless.
2. **Cero doble escritura:** Cuando Tier 2 responde con éxito (`httpOk && data?.ok`), el repositorio actualiza el estado local y retorna de inmediato **sin** repetir la mutación contra Supabase desde el navegador (evitando duplicar XP, monedas, compras o entregas).
3. **Resiliencia en cascada (Fallback):** Si el backend Express no está accesible, el repositorio utiliza el cliente Supabase del navegador (sujeto a RLS) y, en ausencia total de red, sincroniza contra `storageStore.js` para no interrumpir la sesión escolar.
4. **Aislamiento estricto del bundle:** Ningún archivo de `src/data/`, `src/components/`, `src/features/` o `src/hooks/` importa `src/services/db.client.js` ni `pg`. Así el bundle `dist/` queda 100% libre de dependencias exclusivas de Node.js y de llaves privadas de servidor.

---

## 3. Convenciones de Diseño, Responsividad y Calidad

- **Tokens semánticos (`src/styles/tokens.css`):** Tema oscuro por defecto (`:root, [data-theme="dark"]`), tema claro completo (`[data-theme="light"]`) y atributos globales de accesibilidad (`data-font-scale`, `data-high-contrast`, `data-reduced-motion`).
- **Cascada responsiva descendente (`src/styles/responsive.css`):** Media queries ordenadas estrictamente de mayor a menor (`1068px → 960px → 833px → 640px → 480px`).
- **Navegación móvil unificada (`<= 833px`):** En pantallas móviles y tabletas compactas se ocultan las pestañas superiores y se renderiza una única barra inferior (`Header.jsx` vía `createPortal`) adaptada al rol activo (*Público*, *Estudiante* o *Docente*).
- **Higiene de código:**
  - Cero `console.log` / `console.warn` / `console.error` en `src/`.
  - Cero fachadas muertas (se eliminaron los antiguos wrappers `src/Autonomous.css`, `src/supabase.js` y `MobileBottomBar.jsx`).
  - Validación estricta de IDs enteros positivos (`parsePositiveIntId`) sin coerciones inseguras como `|| 1`.
