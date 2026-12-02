# 🚀 CodeKids — Plataforma Gamificada de Pensamiento Computacional y Programación

<p align="center">
  <img src="public/images/logo_horizontal.jpg" alt="CodeKids - Logotipo Oficial Horizontal" width="680" />
</p>

<p align="center">
  <b>Aventura Educativa Multilenguaje (Blockly · Python · HTML5 · JavaScript) con Tutor IA PIPO</b><br>
  <i>Arquitectura Cliente/Servidor en 3 Capas · Modelo Relacional 3FN (14 Tablas) · Roles & RLS en PostgreSQL · React 19 + Express 5 + Vercel Serverless</i>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PostgreSQL-16%2B%20%283FN%20%2B%20RLS%29-blue?logo=postgresql&logoColor=white" alt="PostgreSQL 16+" />
  <img src="https://img.shields.io/badge/Supabase-Cloud%20Sync-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Express-5.3.0%20%2B%20Serverless-lightgrey?logo=express" alt="Express 5" />
  <img src="https://img.shields.io/badge/React-19.x%20%2B%20Vite-61DAFB?logo=react&logoColor=black" alt="React 19 + Vite" />
  <img src="https://img.shields.io/badge/Google%20Blockly-13.3.0-4285F4?logo=google&logoColor=white" alt="Blockly" />
  <img src="https://img.shields.io/badge/PIPO%20IA-Gemini%20%2B%20Ollama-8E75B2?logo=googlegemini&logoColor=white" alt="PIPO IA" />
  <img src="https://img.shields.io/badge/Tests-12%2F12%20Passing-brightgreen" alt="Tests Passing" />
</p>

---

**CodeKids** es una plataforma educativa interactiva diseñada para que niñas, niños y jóvenes de básica primaria y secundaria desarrollen **pensamiento computacional**, inicien con **bloques visuales (Google Blockly)**, den el salto hacia **Python** y exploren **desarrollo web con HTML5 y JavaScript**, acompañados en todo momento por **PIPO**, un tutor inteligente con retroalimentación formativa en tiempo real.

---

## 📚 Centro de Documentación y Bitácora del Proyecto

Toda la documentación técnica, pedagógica, relacional e histórica se encuentra organizada y actualizada en los siguientes documentos:

- 📜 **[`HISTORIAL_Y_BITACORA.md`](./HISTORIAL_Y_BITACORA.md):** Cronología completa por etapas de **todo lo que se hizo en el proyecto**, problemas técnicos resueltos, inventario de componentes obsoletos depurados y estado actual.
- 📂 **[`docs/README.md`](./docs/README.md):** Índice maestro del entorno de documentación:
  - 🏛️ [`docs/01-arquitectura-y-capas.md`](./docs/01-arquitectura-y-capas.md) — Arquitectura en 3 capas, política sin doble escritura, tokens CSS y reglas de calidad.
  - 🗄️ [`docs/02-base-de-datos-y-seguridad.md`](./docs/02-base-de-datos-y-seguridad.md) — Modelo 3FN de 14 tablas, triggers PL/pgSQL, RLS, seguridad Argon2id/PBKDF2 y 4 informes SQL.
  - 🧩 [`docs/03-modulos-pedagogia-e-ia.md`](./docs/03-modulos-pedagogia-e-ia.md) — Laboratorios Blockly/Python/HTML5/JS, micro-aprendizaje STEAM, consola docente, tutor PIPO (Gemini + Ollama) y barra móvil unificada.
  - 🔌 [`docs/04-api-despliegue-y-pruebas.md`](./docs/04-api-despliegue-y-pruebas.md) — Catálogo de las 38 rutas HTTP, configuración `.env`, despliegue Serverless en Vercel y suite de pruebas.
  - 📐 [`docs/modelos/`](./docs/modelos/) y [`docs/entregables/`](./docs/entregables/) — Diagramas vectoriales/PDF del modelo relacional y memoria académica del proyecto.

---

## ✨ Capacidades Principales

1. **Experiencia Gamificada y Micro-Aprendizaje STEAM (`StudentDashboard`):**
   - HUD dinámico (XP, nivel, racha y monedas), tienda de avatares con validación de saldo real, evaluación diagnóstica, cápsulas de micro-aprendizaje con *steppers* interactivos y glosario STEAM contextual.
2. **Laboratorios Interactivos Multilenguaje:**
   - **Google Blockly (`BlocklyMission.jsx`):** tablero robótico 3x3 paso a paso, evidencia serializada y soporte táctil completo en móviles.
   - **Transición a Python (`PythonMission.jsx`):** intérprete educativo con validación de sangría de 4 espacios y consola interactiva.
   - **Expansión Multilenguaje (`CodeWorldLab.jsx`):** misiones avanzadas en **Python**, **Ciudadela HTML5** y **Neo-Tokio JavaScript** con vista previa holográfica segura.
3. **Consola Docente con Analítica SQL en Vivo (`TeacherDashboard`):**
   - Creación dinámica de cursos, matrícula desde directorio de BD, CRUD de actividades escolares, bandeja de calificación (`0.0` a `5.0`) y visor SQL interactivo (`HAVING AVG < 3.0`, tasa de reintentos, economía gamificada y ranking).
4. **Tutor Inteligente PIPO Híbrido (Google Gemini + Ollama Local):**
   - *Coaching* inmediato post-ejercicio (`PipoCoachCard`), rutas adaptativas para cada alumno y diagnóstico grupal con sugerencia automática de retos para el docente.
5. **Seguridad y Resiliencia en 3 Capas:**
   - PostgreSQL 16+ en 3FN (14 tablas), roles de mínimo privilegio, políticas RLS, hashing Argon2id + PBKDF2-SHA256, rotación de Refresh Tokens, protección CSRF, *Rate Limiting* y 2FA/TOTP opcional.
6. **Accesibilidad e Interfaz Móvil Unificada:**
   - Tema oscuro/claro, escala tipográfica, alto contraste, reducción de movimiento y una única barra inferior móvil adaptada automáticamente a cada rol.

---

## 🗂️ Estructura Limpia del Proyecto

```text
CODE KIDS/
├── api/
│   └── index.js                      # Entrypoint Serverless para Vercel (/api/*)
├── docs/                             # Entorno oficial de documentación
│   ├── README.md                     # Índice navegable del entorno documental
│   ├── 01-arquitectura-y-capas.md    # Especificación de las 3 capas y sistema de estilos
│   ├── 02-base-de-datos-y-seguridad.md # Modelo 3FN (14 tablas), RLS, Auth y analítica SQL
│   ├── 03-modulos-pedagogia-e-ia.md  # Laboratorios, STEAM, consola docente y PIPO IA
│   ├── 04-api-despliegue-y-pruebas.md # Catálogo de 38 rutas HTTP, Vercel y testing
│   ├── entregables/                  # Memoria académica formal (.docx)
│   └── modelos/                      # Diagramas del modelo relacional (.svg y .pdf)
├── public/
│   └── images/                       # Logotipos oficiales e ilustraciones 3D de mundos
├── server/                           # Backend modular Express 5
│   ├── ai/                           # Cliente híbrido Gemini/Ollama, prompts y rutas PIPO
│   ├── api/                          # Controladores RESTful (/api/v1/*) y tests CRUD/SQL
│   └── auth/                         # Seguridad Argon2id, JWT/Refresh, CSRF, TOTP y tests
├── sql/                              # Entregables de Base de Datos PostgreSQL 16+
│   ├── 01_schema_13_tables.sql       # DDL normalizado en 3FN (14 tablas y triggers)
│   ├── 02_roles_and_rls.sql          # Roles PostgreSQL, Column Security y políticas RLS
│   ├── 03_seed_data.sql              # Semilla académica inicial
│   ├── 04_analytical_queries.sql     # Informes complejos (GROUP BY / HAVING)
│   ├── 05_backup_command.sh          # Script de respaldo pg_dump
│   └── backup.sql                    # Volcado lógico completo
├── src/                              # Aplicación Frontend React 19 + Capa de Servicios
│   ├── components/                   # Layout global (Header, Footer, A11y) y UI reutilizable
│   ├── data/                         # Repositorios cliente, cliente HTTP, Supabase y glosario
│   ├── domain/                       # Reglas puras de progreso y catálogos gamificados
│   ├── engines/                      # Motores de física 2D, Blockly, Python y preview HTML/JS
│   ├── features/                     # Vistas por dominio (landing, auth, student, teacher)
│   ├── hooks/                        # Hooks de sesión, aula, navegación, Blockly e IA PIPO
│   ├── services/                     # Servicios de negocio del servidor conectados a PostgreSQL
│   ├── styles/                       # Sistema de estilos modular basado en design tokens
│   ├── App.jsx                       # Compositor raíz multi-vista
│   ├── BlocklyMission.jsx            # Laboratorio visual Google Blockly
│   ├── CodeWorldLab.jsx              # Laboratorio multilenguaje (Python avanzado, HTML5, JS)
│   ├── PresentationLanding.jsx       # Página pública institucional
│   ├── PythonMission.jsx             # Laboratorio de transición a Python
│   └── main.jsx                      # Punto de montaje React
├── .env.example                      # Plantilla documentada de variables de entorno
├── HISTORIAL_Y_BITACORA.md           # Historial completo de todo lo realizado en el proyecto
├── README.md                         # Presentación general y guía rápida
├── package.json                      # Scripts y dependencias del proyecto
├── server.js                         # Ensamblador HTTP/Express unificado
├── supabase_expansion_payload.json   # Catálogo curricular de expansión multilenguaje
├── vercel.json                       # Configuración de enrutamiento SPA + API en Vercel
└── vite.config.js                    # Configuración de Vite con middleware API integrado
```

---

## ⚙️ Instalación, Configuración y Ejecución Rápida

### 1. Requisitos
- **Node.js** 18+ (compatible con Node 20/22/26+) y **npm**.

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno (opcional en local, recomendado para IA/Nube)
Copia `.env.example` como `.env` y define las credenciales que desees habilitar:
```env
API_PORT=3001
GEMINI_API_KEY=tu_clave_gemini_opcional
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_anon
# DATABASE_URL=postgresql://postgres.xxx:password@aws-0-region.pooler.supabase.com:6543/postgres
```

### 4. Comandos disponibles
```bash
# Iniciar entorno de desarrollo completo (Vite SPA + API middleware integrado en /api/*)
npm run dev

# Iniciar únicamente el servidor API Express standalone (http://127.0.0.1:3001)
npm run api

# Ejecutar la suite completa de pruebas automatizadas (12 pruebas: Seguridad + CRUD + Informes SQL)
npm test

# Compilar bundle optimizado de producción en dist/
npm run build
```

---

<p align="center">
  <b>CodeKids</b> — Ingeniería de Sistemas · Universidad Francisco de Paula Santander Ocaña · 2026
</p>
