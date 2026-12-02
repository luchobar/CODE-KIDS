import { createHash } from 'node:crypto';
import { executePostgresQuery, supabaseClient } from '../../src/services/db.client.js';

const MAX_MEMORY_ENTRIES = 250;
const memoryCache = new Map();

/**
 * Genera un hash SHA-256 determinista a partir de cualquier estructura JSON.
 * @param {unknown} value
 * @returns {string}
 */
export function computeStableHash(value) {
  const serialized = JSON.stringify(value ?? null);
  return createHash('sha256').update(serialized).digest('hex').slice(0, 32);
}

/**
 * Construye una clave única y segura para el almacenamiento en caché.
 * @param {string} type
 * @param {string} scopeKey
 * @param {string} inputHash
 * @returns {string}
 */
export function buildCacheKey(type, scopeKey, inputHash) {
  const safeScope = String(scopeKey || 'global')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9°_-]+/g, '_')
    .slice(0, 48);
  return `${type}:${safeScope}:${inputHash}`.slice(0, 160);
}

function pruneMemoryCache() {
  const now = Date.now();
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.expiresAt <= now) {
      memoryCache.delete(key);
    }
  }
  while (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (!oldestKey) break;
    memoryCache.delete(oldestKey);
  }
}

/**
 * Obtiene un resultado cacheado desde memoria o BD (PostgreSQL/Supabase) si sigue vigente.
 * @param {string} cacheKey
 * @returns {Promise<{ payload: Record<string, any>, cachedAt: string, cacheLayer: 'memory' | 'database' } | null>}
 */
export async function getCachedAiResult(cacheKey) {
  const now = Date.now();
  const mem = memoryCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAt > now) {
      return {
        payload: structuredClone(mem.payload),
        cachedAt: mem.cachedAt,
        cacheLayer: 'memory',
      };
    }
    memoryCache.delete(cacheKey);
  }

  try {
    const rows = await executePostgresQuery(
      `SELECT payload_json, creado_en, expira_en
         FROM ia_cache_resultados
        WHERE cache_key = $1 AND expira_en > NOW()
        LIMIT 1`,
      [cacheKey],
    );
    if (Array.isArray(rows) && rows[0]?.payload_json) {
      const expiresAt = new Date(rows[0].expira_en).getTime();
      const cachedAt = new Date(rows[0].creado_en).toISOString();
      memoryCache.set(cacheKey, {
        payload: rows[0].payload_json,
        cachedAt,
        expiresAt,
      });
      return {
        payload: structuredClone(rows[0].payload_json),
        cachedAt,
        cacheLayer: 'database',
      };
    }
  } catch {
    // La tabla opcional puede no existir todavía; continúa silenciosamente.
  }

  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('ia_cache_resultados')
        .select('payload_json, creado_en, expira_en')
        .eq('cache_key', cacheKey)
        .gt('expira_en', new Date().toISOString())
        .maybeSingle();
      if (data?.payload_json) {
        const expiresAt = new Date(data.expira_en).getTime();
        const cachedAt = new Date(data.creado_en).toISOString();
        memoryCache.set(cacheKey, {
          payload: data.payload_json,
          cachedAt,
          expiresAt,
        });
        return {
          payload: structuredClone(data.payload_json),
          cachedAt,
          cacheLayer: 'database',
        };
      }
    } catch {
      // Silencioso si la tabla no existe o no tiene permisos.
    }
  }

  return null;
}

/**
 * Almacena un resultado validado en caché en memoria y lo persiste opcionalmente en BD.
 * @param {{
 *   cacheKey: string,
 *   type: string,
 *   groupCode?: string | null,
 *   inputHash: string,
 *   payload: Record<string, any>,
 *   source?: string,
 *   ttlMs?: number,
 * }} params
 */
export async function setCachedAiResult({
  cacheKey,
  type,
  groupCode = null,
  inputHash,
  payload,
  source = 'pipo',
  ttlMs = 15 * 60 * 1000,
}) {
  pruneMemoryCache();
  const now = Date.now();
  const expiresAt = now + Math.max(10_000, Number(ttlMs) || 60_000);
  const cachedAt = new Date(now).toISOString();
  const expiresIso = new Date(expiresAt).toISOString();

  memoryCache.set(cacheKey, {
    payload: structuredClone(payload),
    cachedAt,
    expiresAt,
  });

  try {
    await executePostgresQuery(
      `INSERT INTO ia_cache_resultados (cache_key, tipo, grupo_codigo, input_hash, payload_json, fuente, creado_en, expira_en)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, NOW(), $7::timestamptz)
       ON CONFLICT (cache_key) DO UPDATE
          SET payload_json = EXCLUDED.payload_json,
              fuente = EXCLUDED.fuente,
              creado_en = NOW(),
              expira_en = EXCLUDED.expira_en`,
      [cacheKey, type, groupCode, inputHash, JSON.stringify(payload), source, expiresIso],
    );
    return { cachedAt, expiresAt: expiresIso };
  } catch {
    // Continúa con fallback Supabase o memoria.
  }

  if (supabaseClient) {
    try {
      await supabaseClient.from('ia_cache_resultados').upsert(
        {
          cache_key: cacheKey,
          tipo: type,
          grupo_codigo: groupCode,
          input_hash: inputHash,
          payload_json: payload,
          fuente: source,
          creado_en: cachedAt,
          expira_en: expiresIso,
        },
        { onConflict: 'cache_key' },
      );
    } catch {
      // Preservado en memoria si no existe tabla remota.
    }
  }

  return { cachedAt, expiresAt: expiresIso };
}

/**
 * Limpia el caché en memoria (útil para pruebas automatizadas).
 */
export function clearMemoryAiCache() {
  memoryCache.clear();
}
