-- =============================================================================
-- CODEKIDS — Tabla de Caché Persistente para Resultados Estructurados de IA (PIPO)
-- Archivo: /sql/06_ai_cache_table.sql
-- Motor: PostgreSQL 16+ / Supabase
-- Descripción: Almacena resultados costosos o deterministas generados por Gemini
--              (radar grupal, alertas tempranas de bloqueo y variaciones) para
--              evitar llamadas redundantes y acelerar el dashboard docente.
-- =============================================================================

CREATE TABLE IF NOT EXISTS ia_cache_resultados (
    cache_key VARCHAR(160) PRIMARY KEY,
    tipo VARCHAR(40) NOT NULL
        CHECK (tipo IN ('group-radar', 'blockage-alerts', 'exercise-variation', 'progressive-hint', 'micro-challenge', 'cause-effect')),
    grupo_codigo VARCHAR(30) NULL,
    input_hash VARCHAR(64) NOT NULL,
    payload_json JSONB NOT NULL,
    fuente VARCHAR(24) NOT NULL DEFAULT 'pipo',
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expira_en TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ia_cache_tipo_grupo
    ON ia_cache_resultados (tipo, grupo_codigo);

CREATE INDEX IF NOT EXISTS idx_ia_cache_expira
    ON ia_cache_resultados (expira_en);
