# 🗄️ 02. Base de Datos Relacional (3FN), Seguridad y Analítica SQL

Este documento detalla el diseño de persistencia en **PostgreSQL 16+ / Supabase**, los mecanismos de seguridad en base de datos y aplicación, y los informes analíticos avanzados implementados en **CodeKids**.

> 📐 **Diagramas visuales:** Consulta el modelo relacional completo en [`modelos/modelo_relacional.svg`](./modelos/modelo_relacional.svg) o [`modelos/modelo_relacional.pdf`](./modelos/modelo_relacional.pdf).

---

## 1. Modelo Relacional Normalizado en 3FN (14 Tablas)

Definido en [`../sql/01_schema_13_tables.sql`](../sql/01_schema_13_tables.sql), el esquema elimina dependencias parciales y transitivas separando catálogos, cuentas, economía gamificada, currículo y gestión de aulas:

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : "1:N asigna"
    USUARIOS ||--o| PERFILES_GAMIFICACION : "1:1 tiene HUD"
    CATALOGO_AVATARES ||--o{ PERFILES_GAMIFICACION : "1:N equipa"
    USUARIOS ||--o{ INVENTARIO_AVATARES_USUARIO : "1:N compra"
    CATALOGO_AVATARES ||--o{ INVENTARIO_AVATARES_USUARIO : "1:N desbloquea"
    CATALOGO_INSIGNIAS ||--o{ INSIGNIAS_USUARIO : "1:N otorga"
    USUARIOS ||--o{ INSIGNIAS_USUARIO : "1:N gana"
    MUNDOS ||--o{ MISIONES : "1:N agrupa"
    USUARIOS ||--o{ PROGRESO_MISIONES_USUARIO : "1:N registra"
    MISIONES ||--o{ PROGRESO_MISIONES_USUARIO : "1:N evalua"
    USUARIOS ||--o{ AULAS : "1:N docente_crea"
    AULAS ||--o{ MATRICULAS_AULA : "1:N inscribe"
    USUARIOS ||--o{ MATRICULAS_AULA : "1:N alumno_pertenece"
    AULAS ||--o{ RETOS_AULA : "1:N publica"
    MISIONES ||--o{ RETOS_AULA : "1:N vincula"
    RETOS_AULA ||--o{ ENTREGAS_RETOS : "1:N recibe"
    USUARIOS ||--o{ ENTREGAS_RETOS : "1:N envia"
```

### Catálogo de las 14 Tablas
| # | Tabla | Clave Primaria / Unicidad | Propósito en el Dominio |
| :---: | :--- | :--- | :--- |
| 1 | `roles` | `id` (`nombre_rol` único) | Catálogo de roles (`estudiante`, `docente`, `administrador`). |
| 2 | `usuarios` | `id` (`correo` `CITEXT` único) | Identidad académica, rol, hash criptográfico, estado `activo` y control de bloqueos. |
| 3 | `perfiles_gamificacion` | `usuario_id` (PK/FK 1:1) | HUD del estudiante: `puntos_xp`, `saldo_monedas`, `racha_dias`, `avatar_activo_id`. |
| 4 | `catalogo_avatares` | `id` (slug texto) | Avatares coleccionables (`astronaut`, `dragon`, `cat`, `robot`, `fox`, `unicorn`) y costo. |
| 5 | `inventario_avatares_usuario` | `(usuario_id, avatar_id)` | Relación asociativa N:M de avatares desbloqueados por cada usuario. |
| 6 | `catalogo_insignias` | `id` (slug texto) | Medallas por hitos de aprendizaje y requisito de XP. |
| 7 | `insignias_usuario` | `(usuario_id, insignia_id)` | Registro histórico de insignias obtenidas con marca de tiempo. |
| 8 | `mundos` | `id` (`slug` único) | Mundos curriculares base y mundos del paquete de expansión multilenguaje. |
| 9 | `misiones` | `id` (`mundo_id, orden`) | Ejercicios interactivos con configuración JSONB, dificultad y recompensas. |
| 10 | `progreso_misiones_usuario` | `(usuario_id, mision_id)` | Estrellas (1–3), estado, número de intentos y evidencia serializada por alumno. |
| 11 | `aulas` | `id` (`codigo_grupo` único) | Cursos escolares (`5° A`, `6° B`, o creados dinámicamente) asociados a un docente. |
| 12 | `matriculas_aula` | `(aula_id, estudiante_id)` | Inscripción N:M de estudiantes en cursos; permite retiro físico sin borrar notas históricas. |
| 13 | `retos_aula` | `id` | Actividades asignadas por el docente a un grupo (Blockly, Python, HTML5 o JS). |
| 14 | `entregas_retos` | `id` (`reto_id, estudiante_id`) | Solución enviada, puntaje `0–100`, calificación `0.00–5.00` y retroalimentación docente/IA. |

### Triggers Procedurales Destacados (PL/pgSQL)
- **`fn_sync_entrega_puntuacion`:** Sincroniza automáticamente la escala gamificada entera (`puntaje` de `0` a `100`) con la escala académica colombiana decimal (`puntuacion` de `0.00` a `5.00`, mediante `ROUND((puntaje / 20.0)::numeric, 2)`) en cada `INSERT` o `UPDATE` de `entregas_retos`.
- **Auditoría `updated_at` e integridad referencial:** `ON DELETE RESTRICT` sobre entidades con historial académico y borrado lógico (`activo = FALSE`) para desactivación segura de cuentas.

---

## 2. Seguridad en Base de Datos y Aplicación (Security by Design)

### 2.1 Roles PostgreSQL, Column-Level Security y RLS (`sql/02_roles_and_rls.sql`)
- **Roles de mínimo privilegio:**
  - `rol_estudiante`: lectura de catálogos/misiones, inserción de entregas propias y actualización exclusiva de su HUD/progreso.
  - `rol_docente`: CRUD completo sobre sus propias aulas y retos, y calificación de entregas de sus alumnos.
  - `rol_admin`: administración global y auditoría.
- **Protección de columnas sensibles:** Se revoca explícitamente `SELECT` sobre `contrasena_hash`, `intentos_fallidos` y `bloqueado_hasta` para `anon`, `authenticated`, `rol_estudiante` y `rol_docente`, exponiendo `public.vista_usuarios_publica` para consultas seguras de directorio.
- **Row Level Security (RLS):** Activado en las 14 tablas (`ENABLE ROW LEVEL SECURITY`) validando `auth.uid()`, `public.current_usuario_id()` y contexto controlado `public.is_pedagogical_demo_context()`.

### 2.2 Autenticación Endurecida en Backend (`server/auth/` y `src/services/password.util.js`)
Además de la validación PBKDF2-HMAC-SHA256 (`100,000` iteraciones, comparación en tiempo constante) en la capa de servicios 3FN, el módulo dedicado `server/auth/` implementa controles de grado producción (con DDL propio en `server/auth/schema.sql`):
- **Argon2id** para hashing de contraseñas y verificación contra diccionario local de **100,000 contraseñas filtradas** (`server/auth/data/breached-top100k.txt`).
- **Sesiones JWT + Refresh Tokens rotativos por familias (`token_family_id`)**: si se detecta el reúso de un refresh token revocado, se invalida automáticamente toda la familia de sesiones del usuario.
- **Cookies `HttpOnly + Secure + SameSite`** y protección **CSRF** de doble envío (`/api/v1/auth/csrf`).
- **Rate Limiting y bloqueo progresivo** (5, 15 y 60 minutos) frente a fuerza bruta y *credential stuffing*, respuestas uniformes contra enumeración de usuarios y sanitización contra *Open Redirect*.
- **2FA / TOTP opcional** con secreto cifrado en AES-256-GCM y tokens de recuperación de contraseña de un solo uso (`selector.verifier` con expiración de 15 minutos).
- **Auditoría sanitizada (`sanitizeAuditMetadata`)** que redacta automáticamente cualquier campo sensible en logs.

---

## 3. Módulo de Informes Analíticos SQL (`sql/04_analytical_queries.sql`)

Expuestos en `src/services/reports.service.js`, `/api/v1/reports/*` y ejecutables en vivo desde el **Visor SQL Interactivo** del panel docente (`SqlAnalyticalReportsPanel.jsx`):

1. **Estudiantes en Riesgo Pedagógico (`GET /api/v1/reports/at-risk-students`):** Combina `entregas_retos`, `retos_aula`, `aulas` y `usuarios` con `GROUP BY` y `HAVING AVG(er.puntuacion) < 3.0` para alertar tempranamente al docente.
2. **Desafíos con Mayor Tasa de Reintentos (`GET /api/v1/reports/high-retry-missions`):** Calcula `COUNT(pmu.usuario_id)` y `ROUND(AVG(pmu.cantidad_intentos), 2)` entre `misiones`, `mundos` y `progreso_misiones_usuario` para detectar cuellos de botella curriculares.
3. **Economía Gamificada y Tienda (`GET /api/v1/reports/gamified-economy`):** Audita XP, `saldo_monedas` y total de avatares adquiridos (`LEFT JOIN inventario_avatares_usuario`) filtrando el rol estudiante mediante subconsulta.
4. **Cuadro de Honor y Ranking por Aula (`GET /api/v1/classrooms/:aulaId/ranking`):** Ordena a los estudiantes matriculados en un grupo según XP, nivel calculado y misiones superadas.
