# 🧩 03. Módulos Funcionales, Pedagogía STEAM e Inteligencia Artificial (PIPO)

Este documento describe los módulos de aprendizaje, los laboratorios interactivos multilenguaje, las herramientas de gestión docente, el motor híbrido de Inteligencia Artificial (**PIPO**) y la experiencia accesible y móvil de **CodeKids**.

---

## 1. Experiencia del Estudiante (Modo Explorador)

El portal del estudiante (`StudentDashboard.jsx`) organiza el aprendizaje mediante **divulgación progresiva en 4 pestañas** sin sobrecarga visual:

1. **Resumen (`StudentOverviewTab.jsx`):** Bienvenida personalizada, progreso de nivel ($\lfloor \text{XP}/100 \rfloor + 1$), racha activa, ruta adaptativa sugerida por **PIPO** (`useAdaptiveRoute`) y acceso rápido a la siguiente misión o evaluación diagnóstica (`AssessmentView.jsx`).
2. **Módulos y Mundos (`StudentLearnTab.jsx` + `WorldMapSection.jsx`):**
   - **Micro-Aprendizaje STEAM (`MicroLearningPanel.jsx` + `pedagogicalModules.js`):** Cápsulas teóricas interactivas con *steppers*, analogías cotidianas, errores comunes y mini-retos de verificación rápida en *Secuencias*, *Bucles*, *Condicionales* y *Depuración/Funciones*.
   - **Glosario Contextual (`ContextualTooltip.jsx` + `pedagogicalGlossary.js`):** Definiciones emergentes accesibles por teclado y tacto para términos clave de programación.
   - **Mapa de Mundos Curriculares:** Desbloqueo progresivo en *El Bosque de las Secuencias*, *La Isla de los Bucles* y *La Cueva de las Decisiones*, además de los mundos de expansión multilenguaje.
3. **Práctica y Retos (`StudentLabsTab.jsx` + `StudentAssignmentsSection.jsx`):** Acceso directo a laboratorios libres, retos escolares publicados por el docente de su curso (`5° A`, `6° B`, etc.) y resolución con entrega calificada (`StudentAssignmentModal.jsx`, `InteractiveExercise.jsx`, `StudentPractice.jsx`).
4. **Progreso (`StudentProgressTab.jsx` + `StudentProfilePanel.jsx`):** Colección de insignias desbloqueadas, estadísticas por habilidad, cambio de curso y **Tienda de Avatares** (`AvatarShopModal.jsx`) con validación real de monedas.

---

## 2. Motores y Laboratorios Interactivos Multilenguaje

### 2.1 Laboratorio Visual Google Blockly (`src/BlocklyMission.jsx`)
- Cuadrícula robótica 3x3 (`RobotGridStage.jsx` + `gridPhysics.js`) con ejecución animada paso a paso, detección de obstáculos, límite de pasos óptimos para obtener 1 a 3 estrellas y serialización automática de bloques (`blocklyConfig.js`).
- **Soporte móvil completo (`useBlocklyWorkspace.js`):** Eventos táctiles habilitados, *toolbox* compacto, auto-*resize* al alternar pestañas móviles (*Instrucciones / Bloques / Escenario*) y controles de zoom adaptados.

### 2.2 Laboratorio de Transición a Python (`src/PythonMission.jsx`)
- Editor de código asistido (`useCodeSnippetEditor.js`) con botones de inserción rápida de comandos para móviles/tabletas, consola de salida en vivo y motor propio (`pythonGridEngine.js`) que valida sangría estricta de 4 espacios, bucles `for ... in range(...)` y condicionales sobre el tablero robótico.

### 2.3 Paquete de Expansión Multilenguaje (`src/CodeWorldLab.jsx` + `src/expansionCatalog.js`)
Impulsado por `supabase_expansion_payload.json` (sincronizable con Supabase mediante `expansionRepository.js`), amplía el currículo hacia desarrollo real:
- **Python Avanzado:** estructuras de datos, funciones, diccionarios multilínea y validación por casos de prueba.
- **Ciudadela HTML5:** construcción de estructura semántica web con previsualización holográfica segura en vivo (`hologramPreview.js`).
- **Neo-Tokio JavaScript:** lógica interactiva, manipulación controlada y verificación automática de resultados.

---

## 3. Consola Docente Integral (`src/features/teacher/`)

Organizada también en **4 vistas especializadas**:
1. **Resumen:** KPIs generales del grupo activo, alertas de estudiantes con rezago y accesos rápidos.
2. **Cursos (`CreateCourseCard.jsx` + `StudentDirectoryCard.jsx`):** Creación dinámica de nuevos cursos escolares en BD, preselección de alumnos y matrícula/retiro individual o masivo desde el directorio real de estudiantes registrados.
3. **Actividades (`CreateAssignmentPanel.jsx` + `AssignmentResultsPanel.jsx`):** Publicación, edición y eliminación (CRUD) de retos asociados a plantillas Blockly, Python, HTML5 o JavaScript, más bandeja de revisión y calificación (`0.0` a `5.0`) con retroalimentación docente.
4. **Analítica SQL e IA (`SqlAnalyticalReportsPanel.jsx` + `TeacherAiInsightsPanel.jsx` + `TeacherPedagogyGuide.jsx`):**
   - **Visor SQL en vivo:** ejecuta los informes complejos (`HAVING AVG < 3.0`, tasa de reintentos, economía gamificada y ranking) mostrando tanto la consulta SQL real como la tabla resultante.
   - **Asesoría Pedagógica con PIPO:** agrupa al salón por perfiles de desempeño y propone ejercicios concretos listos para asignar en un clic.

---

## 4. Arquitectura Híbrida del Tutor IA "PIPO" (`server/ai/`)

**PIPO** opera como asistente pedagógico transversal para estudiantes y docentes mediante un motor dual en `server/ai/ollamaClient.js`:

1. **Proveedor Primario en Nube — Google Gemini API:**
   - Se activa automáticamente al definir `GEMINI_API_KEY` (ideal para despliegues Serverless en Vercel y entornos sin GPU local).
   - Soporta cadena de modelos actuales (`GEMINI_MODEL` configurable + *fallback* automático `gemini-4-hydrogen` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) y reintento limpio si un modelo rechaza esquemas JSON estrictos (`HTTP 400`).
2. **Proveedor Local de Respaldo — Ollama (`127.0.0.1:11434`):**
   - Si no hay clave en la nube, utiliza inferencia local (`qwen2.5:3b` por defecto) con auto-arranque silencioso y calentamiento de modelo (`ensureOllamaReady`).
3. **Resiliencia Determinista en Cliente (`progressRules.js`):**
   - Si ni Gemini ni Ollama están disponibles (modo 100% offline), los hooks (`usePipoExerciseCoach`, `useAdaptiveRoute`, `useTeacherInsights`) generan retroalimentación pedagógica estructurada basada en reglas curriculares para que la interfaz jamás falle.

### Los 4 Flujos Inteligentes de PIPO (`/api/ai/*`)
- **`POST /api/ai/coach` (`PipoCoachCard.jsx` + `usePipoExerciseCoach.js`):** Retroalimentación inmediata post-ejercicio (celebra fortalezas concretas al superar un reto o entrega una pista socrática sin regalar la respuesta cuando falla un intento).
- **`POST /api/ai/student-route` (`useAdaptiveRoute.js`):** Recomienda hasta 3 misiones prioritarias según las habilidades más débiles y estrellas pendientes del alumno.
- **`POST /api/ai/evaluate`:** Evalúa entregas escolares generando puntaje sugerido, retroalimentación para el niño y recomendación didáctica para el docente.
- **`POST /api/ai/teacher-insights` (`useTeacherInsights.js`):** Analiza las métricas grupales del aula, detecta clústeres de aprendizaje y sugiere retos personalizados no repetidos.

---

## 5. Accesibilidad e Interfaz Móvil Unificada

- **Menú de Accesibilidad (`AccessibilityMenu.jsx` + `useAccessibility.js`):** Conmutación instantánea entre tema oscuro y claro, 3 escalas tipográficas (`normal`, `large`, `xlarge`), modo de alto contraste, reducción de animaciones y control de efectos de sonido (`useAudioEffects.js`).
- **Barra Inferior Móvil Única (`Header.jsx` + `navigation-views.css`):** En dispositivos `<= 833px`, se eliminan todas las barras secundarias repetidas y se presenta una sola barra fija inferior adaptada automáticamente a las 4 vistas del rol activo (*Visitante*, *Estudiante* o *Docente*), respetando `safe-area-inset-bottom` en iOS/Android.
