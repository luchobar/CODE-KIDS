# 📚 Entorno de Documentación — CodeKids

Bienvenido al centro oficial de documentación técnica, pedagógica e histórica de **CodeKids**. Este directorio consolida toda la arquitectura vigente, las decisiones de ingeniería, el modelo de datos, los motores educativos, la integración con Inteligencia Artificial (**PIPO**) y los entregables académicos del proyecto.

---

## 🧭 Índice General de Documentación

| Documento | Propósito y Alcance |
| :--- | :--- |
| [**`../HISTORIAL_Y_BITACORA.md`**](../HISTORIAL_Y_BITACORA.md) | **Bitácora maestra del proyecto:** cronología completa por etapas de todo lo que se construyó, problemas resueltos, archivos obsoletos depurados e inventario actual. |
| [**`01-arquitectura-y-capas.md`**](./01-arquitectura-y-capas.md) | **Arquitectura de Software en 3 Capas:** separación Frontend / Backend / Datos, política sin doble escritura, aislamiento del bundle, sistema de estilos por tokens y reglas de calidad. |
| [**`02-base-de-datos-y-seguridad.md`**](./02-base-de-datos-y-seguridad.md) | **Modelo Relacional 3FN, Seguridad y Analítica SQL:** catálogo de las 14 tablas PostgreSQL, triggers PL/pgSQL, roles y políticas RLS, seguridad criptográfica Argon2id/PBKDF2 y los 4 informes analíticos. |
| [**`03-modulos-pedagogia-e-ia.md`**](./03-modulos-pedagogia-e-ia.md) | **Módulos Funcionales, Pedagogía STEAM y Tutor PIPO:** laboratorios Blockly, Python, HTML5 y JavaScript, micro-aprendizaje, consola docente, IA real (Gemini + Ollama), accesibilidad y barra móvil unificada. |
| [**`04-api-despliegue-y-pruebas.md`**](./04-api-despliegue-y-pruebas.md) | **Referencia de API, Despliegue y Pruebas:** catálogo completo de las 38 rutas HTTP, configuración de variables `.env`, arquitectura Serverless en Vercel y suite de 12 pruebas automatizadas. |

---

## 🗂️ Diagramas y Entregables Académicos Incluidos

Además de las guías en Markdown, este entorno agrupa los recursos formales del proyecto:

- **Diagramas del Modelo Relacional (`docs/modelos/`):**
  - [`modelos/modelo_relacional.svg`](./modelos/modelo_relacional.svg) — Diagrama vectorial escalable del modelo de 14 tablas en 3FN.
  - [`modelos/modelo_relacional.pdf`](./modelos/modelo_relacional.pdf) — Versión lista para impresión y sustentación del diagrama relacional.
- **Documento Académico (`docs/entregables/`):**
  - [`entregables/descripcion_proyecto.docx`](./entregables/descripcion_proyecto.docx) — Memoria descriptiva formal del proyecto universitario (*UFPS Ocaña — Ingeniería de Sistemas*).
- **Scripts Oficiales de Base de Datos (`../sql/`):**
  - [`../sql/01_schema_13_tables.sql`](../sql/01_schema_13_tables.sql) — Esquema DDL normalizado (14 tablas, índices y triggers).
  - [`../sql/02_roles_and_rls.sql`](../sql/02_roles_and_rls.sql) — Roles de motor, revocación de columnas sensibles y políticas RLS.
  - [`../sql/03_seed_data.sql`](../sql/03_seed_data.sql) — Semilla inicial de roles, usuarios, mundos, misiones, aulas y entregas.
  - [`../sql/04_analytical_queries.sql`](../sql/04_analytical_queries.sql) — Consultas analíticas avanzadas (`JOIN`, `GROUP BY`, `HAVING`).
  - [`../sql/05_backup_command.sh`](../sql/05_backup_command.sh) y [`../sql/backup.sql`](../sql/backup.sql) — Respaldo lógico completo en PostgreSQL.

---

## 🗺️ Vista Rápida del Ecosistema CodeKids

```mermaid
flowchart LR
    subgraph Cliente ["Capa 1 · Frontend React 19 + Vite"]
        Public["Landing & Auth"]
        Student["Portal Estudiante\n(Blockly · Python · HTML/JS · Micro-Learning)"]
        Teacher["Consola Docente\n(Cursos · Retos · Notas · Visor SQL)"]
    end

    subgraph Servidor ["Capa 2 · Backend Express 5 / Vercel Serverless"]
        APIv1["REST CRUD & Reportes\n(/api/v1/*)"]
        AuthV1["Seguridad & Sesiones\n(/api/v1/auth/*)"]
        PipoAI["Tutor PIPO IA\n(/api/ai/* · Gemini / Ollama)"]
    end

    subgraph Datos ["Capa 3 · Persistencia y Resiliencia"]
        PG["PostgreSQL 16+ / Supabase\n(14 Tablas 3FN + RLS)"]
        Local["Fallback Controlado\n(storageStore / Memoria)"]
    end

    Cliente --> APIv1 & AuthV1 & PipoAI
    APIv1 & AuthV1 --> PG
    Cliente -.->|Solo si Tier 2 no responde| Local
```

---

## ⚡ Comandos Esenciales de Verificación

```bash
# Instalar dependencias
npm install

# Levantar frontend de desarrollo (incluye middleware API integrado en Vite)
npm run dev

# Levantar servidor Express standalone en http://127.0.0.1:3001
npm run api

# Ejecutar las 12 pruebas automatizadas (Seguridad Auth + CRUD 3FN + Informes SQL)
npm test

# Compilar bundle de producción en dist/
npm run build
```
