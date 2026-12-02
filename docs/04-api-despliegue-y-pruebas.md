# 🔌 04. Referencia de API (38 Rutas), Despliegue y Pruebas Automatizadas

Este documento reúne los contratos HTTP completos del backend unificado (`server.js` / `api/index.js`), las variables de entorno soportadas, el flujo de despliegue en **Vercel** y la ejecución de la suite de pruebas automatizadas.

---

## 1. Catálogo Completo de Endpoints HTTP (38 Rutas)

El ensamblador `server.js` despacha tres familias de rutas bajo `/api`:

### 1.1 Salud y Tutor IA PIPO (`server/ai/routes.js` — 5 rutas)
| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/api/health` | Estado del asistente PIPO y disponibilidad de motor (`?probe=1` ejecuta prueba activa). |
| `POST` | `/api/ai/student-route` | Ruta adaptativa personalizada con hasta 3 misiones recomendadas para el estudiante. |
| `POST` | `/api/ai/evaluate` | Evaluación asistida por IA de una entrega o intento de misión. |
| `POST` | `/api/ai/teacher-insights` | Diagnóstico grupal del curso, clústeres de desempeño y retos sugeridos al docente. |
| `POST` | `/api/ai/coach` | Coaching inmediato post-ejercicio (`message`, `tip`, `strength`) para `PipoCoachCard`. |

---

### 1.2 Seguridad y Sesiones Endurecidas (`server/auth/routes.js` — 11 rutas)
| Método | Ruta | Protección | Descripción |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/v1/auth/csrf` | Pública | Emite cookie y token CSRF criptográfico de doble envío. |
| `POST` | `/api/v1/auth/register` | CSRF | Registro seguro con Argon2id, verificación anti-brechas (top 100k) y sesión inicial. |
| `POST` | `/api/v1/auth/login` | CSRF + RateLimit | Inicio de sesión con bloqueo progresivo, detección MFA y emisión de cookies `HttpOnly`. |
| `POST` | `/api/v1/auth/mfa/verify` | CSRF | Verificación de segundo factor TOTP o código de respaldo de un solo uso. |
| `POST` | `/api/v1/auth/mfa/setup` | CSRF + Auth | Generación y activación de secreto TOTP cifrado (AES-256-GCM) y códigos de respaldo. |
| `POST` | `/api/v1/auth/refresh` | CSRF | Rotación de Refresh Token con revocación total de familia ante detección de reúso. |
| `POST` | `/api/v1/auth/logout` | CSRF | Revocación inmediata de sesión activa y limpieza de cookies. |
| `POST` | `/api/v1/auth/password-reset/request` | CSRF | Solicitud de recuperación sin enumeración de cuentas (token de 15 min). |
| `POST` | `/api/v1/auth/password-reset/confirm` | CSRF | Confirmación de cambio de clave con token de un solo uso e invalidación de sesiones. |
| `GET` | `/api/v1/auth/me` | Auth JWT | Retorna el perfil autenticado asociado al Access Token vigente. |
| `GET` | `/api/v1/auth/oauth/:provider` | Pública | Redirección segura hacia proveedor OAuth2/OIDC con sanitización anti *Open Redirect*. |

---

### 1.3 CRUD Relacional 3FN e Informes Analíticos (`server/api/routes.js` — 22 rutas)
| Método | Ruta | Operación / Servicio (`src/services/`) |
| :---: | :--- | :--- |
| `GET` | `/api/v1/reports` | Consolidado de los 3 informes analíticos (`getAllAnalyticalReports`). |
| `GET` | `/api/v1/reports/at-risk-students` | Informe 1: Estudiantes con `HAVING AVG(puntuacion) < 3.0` (`getAtRiskStudentsReport`). |
| `GET` | `/api/v1/reports/high-retry-missions` | Informe 2: Misiones con mayor promedio de reintentos (`getHighRetryMissionsReport`). |
| `GET` | `/api/v1/reports/gamified-economy` | Informe 3: Balance de XP, monedas y avatares (`getGamifiedEconomyReport`). |
| `POST` | `/api/v1/users` | **Create:** Registro de usuario en modelo 3FN (`registerUserAccount`). |
| `POST` | `/api/v1/users/login` | **Auth/Read:** Validación PBKDF2/Argon2id (`authenticateUserAccount`). |
| `PATCH` | `/api/v1/users/password` | **Update:** Cambio de contraseña con hash criptográfico (`updateUserAccountPassword`). |
| `DELETE` | `/api/v1/users/:id` | **Delete:** Borrado lógico (`activo = FALSE`) o físico controlado (`deactivateUserAccount`). |
| `GET` | `/api/v1/students/:id/hud` | **Read:** HUD completo del alumno (`getStudentHudProfile`). |
| `PATCH` | `/api/v1/students/:id/rewards` | **Update:** Otorga XP, monedas, estrellas y guarda evidencia (`updateRewardsAfterMission`). |
| `PATCH` | `/api/v1/students/:id/avatar` | **Update:** Equipa un avatar adquirido (`changeActiveAvatar`). |
| `GET` | `/api/v1/missions/map` | **Read:** Lista mundos y misiones con progreso por usuario (`listMapMissionsWithProgress`). |
| `GET` | `/api/v1/store/catalog` | **Read:** Catálogo de tienda e inventario del alumno (`getAvatarStoreCatalog`). |
| `POST` | `/api/v1/store/purchase` | **Create/Update:** Compra de avatar validando saldo suficiente (`purchaseStoreAvatar`). |
| `POST` | `/api/v1/classrooms/:aulaId/enrollments` | **Create:** Matrícula de estudiante en aula (`enrollStudentInAula`). |
| `DELETE` | `/api/v1/classrooms/:aulaId/enrollments/:estudianteId` | **Delete:** Retiro de estudiante del aula preservando historial (`unenrollStudentFromAula`). |
| `GET` | `/api/v1/classrooms/:aulaId/ranking` | **Read (Informe 4):** Ranking del curso por XP y misiones (`getClassroomRanking`). |
| `POST` | `/api/v1/challenges` | **Create:** Publica un reto escolar en un aula (`publishAulaChallenge`). |
| `PUT` | `/api/v1/challenges/:id` | **Update:** Actualiza título, instrucciones, habilidad o estado (`updateAulaChallenge`). |
| `DELETE` | `/api/v1/challenges/:id` | **Delete:** Elimina o archiva un reto escolar (`deleteAulaChallenge`). |
| `POST` | `/api/v1/submissions` | **Create:** Registra entrega de reto por estudiante (`submitChallengeDelivery`). |
| `PATCH` | `/api/v1/submissions/:id/grade` | **Update:** Califica entrega (`0.0`–`5.0`) y guarda feedback (`gradeStudentSubmission`). |

---

## 2. Variables de Entorno (`.env`)

Plantilla disponible en [`../.env.example`](../.env.example):

| Variable | Requerida | Uso |
| :--- | :---: | :--- |
| `API_PORT` | No (`3001`) | Puerto local cuando se ejecuta `npm run api`. |
| `GEMINI_API_KEY` | Recomendada | Activa el motor en la nube Google Gemini para el tutor PIPO (local y Vercel). |
| `GEMINI_MODEL` | No | Sobrescribe el modelo preferido de Gemini (ignora automáticamente modelos `1.x`/`2.x` obsoletos). |
| `OLLAMA_URL` | No | Endpoint local de Ollama (`http://127.0.0.1:11434`) cuando no se configura Gemini. |
| `OLLAMA_MODEL` | No | Modelo local por defecto (`qwen2.5:3b`). |
| `VITE_SUPABASE_URL` | Opcional | URL del proyecto Supabase para sincronización directa y lectura desde cliente. |
| `VITE_SUPABASE_ANON_KEY` | Opcional | Llave pública `anon` sujeta a políticas RLS en Supabase. |
| `DATABASE_URL` | Opcional | Cadena de conexión PostgreSQL 16+ para el pool transaccional del servidor (`pg`). |

---

## 3. Despliegue en Producción (Vercel Serverless + SPA)

La configuración en [`../vercel.json`](../vercel.json) y [`../api/index.js`](../api/index.js) permite desplegar frontend y backend en un único proyecto Vercel sin servidores externos:
1. Cualquier solicitud a `/api/(.*)` es enrutada a la función Serverless `api/index.js`, que invoca `handleApiRequest` de `server.js` (exponiendo tanto el Tutor PIPO con Gemini como `/api/v1/*`).
2. Cualquier ruta de interfaz `/((?!api/).*)` sirve `index.html` de la compilación Vite (`dist/`).
3. En el panel de Vercel basta con configurar `GEMINI_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y (opcionalmente) `DATABASE_URL`.

---

## 4. Suite de Pruebas Automatizadas (`npm test`)

El comando `npm test` ejecuta con el *test runner* nativo de Node.js **ambas suites oficiales (12 pruebas en total)**:

1. **`server/auth/__tests__/auth.security.test.js` (8 pruebas integrales):**
   - Hashing Argon2id y rechazo de contraseñas filtradas/débiles.
   - Comparación *timing-safe* y neutralización de *Open Redirect*.
   - Normalización de correo y emisión de cookies `HttpOnly + Secure + SameSite`.
   - Protección CSRF, anti-enumeración de usuarios y validación de longitudes máximas.
   - *Rate Limiting* al 6.º intento y bloqueo progresivo ante *Credential Stuffing*.
   - Invalidación inmediata en Logout y revocación de familia completa ante robo/reúso de Refresh Token.
   - Recuperación de contraseña de un solo uso y flujo completo 2FA/TOTP.
   - Neutralización de inyección SQL y redacción estricta de secretos en auditoría.
2. **`server/api/__tests__/crud_and_reports.test.js` (4 pruebas integrales):**
   - Verificación del Informe 1 (`HAVING AVG(puntuacion) < 3.0`).
   - Verificación del Informe 2 (tasa de reintentos con `COUNT`, `AVG`, `INNER JOIN`).
   - Verificación del Informe 3 (economía gamificada con `LEFT JOIN`).
   - Ciclo CRUD completo (`CREATE`, `READ`, `UPDATE`, `DELETE`) sobre usuarios, matrículas, tienda de avatares, retos y calificaciones en la capa de servicios 3FN.
