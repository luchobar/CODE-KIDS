import {
  buildCacheKey,
  computeStableHash,
  getCachedAiResult,
  setCachedAiResult,
} from '../aiCacheStore.js';
import { askStructuredAi } from '../ollamaClient.js';
import { DEFAULT_MISSIONS } from '../prompts.js';
import {
  BLOCKAGE_ALERTS_JSON_SCHEMA,
  BlockageAlertsOutputSchema,
  EXERCISE_VARIATION_JSON_SCHEMA,
  ExerciseVariationOutputSchema,
  GROUP_RADAR_JSON_SCHEMA,
  GroupRadarOutputSchema,
  VALID_TEMPLATE_IDS,
} from '../schemas/teacherSchemas.js';

const RADAR_CACHE_TTL_MS = 15 * 60 * 1000;
const ALERTS_CACHE_TTL_MS = 10 * 60 * 1000;
const VARIATION_CACHE_TTL_MS = 60 * 60 * 1000;

/**
 * Calcula deterministamente los 3 conceptos con mayor incidencia de falencias en el grupo
 * combinando entregas recientes (<80% o no logradas) y falencias declaradas en nómina.
 */
function aggregateGroupWeakConcepts(roster = [], submissions = []) {
  const totalStudents = Math.max(
    1,
    new Set([
      ...roster.map((s) => String(s.name || s.id || '').trim()).filter(Boolean),
      ...submissions.map((s) => String(s.studentName || '').trim()).filter(Boolean),
    ]).size,
  );

  const conceptMap = new Map();

  const ensureConcept = (rawName) => {
    const concept = String(rawName || 'Lógica general').trim().slice(0, 60) || 'Lógica general';
    if (!conceptMap.has(concept)) {
      conceptMap.set(concept, {
        concept,
        affectedStudents: new Set(),
        failedSubmissions: 0,
        totalAttempts: 0,
        samples: [],
      });
    }
    return conceptMap.get(concept);
  };

  for (const sub of submissions) {
    const score = Number(sub.score ?? 100);
    const failed = sub.success === false || score < 80;
    const attempts = Math.max(1, Number(sub.attempts) || 1);
    if (failed || attempts >= 3) {
      const bucket = ensureConcept(sub.skill || 'Lógica general');
      if (sub.studentName) bucket.affectedStudents.add(String(sub.studentName).trim());
      bucket.failedSubmissions += 1;
      bucket.totalAttempts += attempts;
      if (bucket.samples.length < 4 && (sub.evidence || sub.feedback)) {
        bucket.samples.push(
          `${sub.studentName || 'Estudiante'} (${score}%, ${attempts} int.): ${String(
            sub.feedback || sub.evidence || '',
          ).slice(0, 120)}`,
        );
      }
    }
  }

  for (const student of roster) {
    const weak = String(student.weak || '').trim();
    const score = Number(student.score ?? 80);
    if (!weak) continue;
    if (score < 85 || conceptMap.size < 3) {
      const bucket = ensureConcept(weak);
      if (student.name) bucket.affectedStudents.add(String(student.name).trim());
    }
  }

  if (conceptMap.size === 0) {
    ensureConcept('Bucles');
    ensureConcept('Condicionales');
    ensureConcept('Secuencias');
  }

  return Array.from(conceptMap.values())
    .map((entry) => {
      const affectedStudentsCount = entry.affectedStudents.size;
      const affectedPercentage = Math.min(
        100,
        Math.round((affectedStudentsCount / totalStudents) * 100),
      );
      const severity =
        affectedPercentage >= 50 || entry.failedSubmissions >= 3
          ? 'alta'
          : affectedPercentage >= 25 || entry.failedSubmissions >= 1
            ? 'media'
            : 'baja';
      return {
        concept: entry.concept,
        affectedStudentsCount,
        affectedPercentage,
        failedSubmissions: entry.failedSubmissions,
        avgAttempts:
          entry.failedSubmissions > 0
            ? Math.round((entry.totalAttempts / entry.failedSubmissions) * 10) / 10
            : 1,
        samples: entry.samples,
        severity,
      };
    })
    .sort(
      (a, b) =>
        b.affectedStudentsCount - a.affectedStudentsCount ||
        b.failedSubmissions - a.failedSubmissions,
    )
    .slice(0, 3);
}

function buildGroupRadarFallback(group, aggregated) {
  const topConcepts = aggregated.map((item) => ({
    concept: item.concept,
    affectedStudentsCount: item.affectedStudentsCount,
    affectedPercentage: item.affectedPercentage,
    dominantErrorPattern:
      item.samples[0] ||
      `Dificultad recurrente al estructurar pasos y validar condiciones en ${item.concept}.`,
    severity: item.severity,
  }));

  const primary = topConcepts[0]?.concept || 'Bucles';
  const secondary = topConcepts[1]?.concept;

  return {
    groupSummary: `En el curso ${group}, el foco principal de refuerzo está en ${primary} (${topConcepts[0]?.affectedPercentage ?? 0}% del grupo)${
      secondary ? ` seguido por ${secondary}` : ''
    }. Se recomienda una activación corta de depuración colectiva antes de la siguiente práctica.`,
    topWeakConcepts: topConcepts,
    tenMinuteReviewActivity: {
      title: `Depuración relámpago de ${primary} en tablero`,
      targetConcepts: topConcepts.map((c) => c.concept),
      materials: 'Proyector o tablero con 1 ejemplo incompleto de 4 líneas/bloques',
      timeline: [
        {
          minutes: 'Min 0–2',
          phase: 'Activación con error visible',
          teacherAction: `Muestra un programa corto de ${primary} con 1 fallo típico y pide al grupo predecir qué hará el robot antes de ejecutarlo.`,
        },
        {
          minutes: 'Min 2–7',
          phase: 'Corrección guiada en parejas',
          teacherAction: 'Cada pareja propone en 60 segundos qué parámetro, giro o condición ajustar y justifica por qué corrige el desvío.',
        },
        {
          minutes: 'Min 7–10',
          phase: 'Verificación rápida y transferencia',
          teacherAction: 'Ejecuta la versión corregida frente a la clase y enlaza con el primer reto individual del día.',
        },
      ],
      quickCheckQuestion: `Antes de presionar «Probar», ¿cómo verificamos si nuestra solución de ${primary} cumple la meta sin pasos de más?`,
    },
  };
}

/**
 * 1. Radar de Falencias Grupales (Diagnóstico de Clase en lote + actividad de 10 min).
 */
export async function generateGroupWeaknessRadar(input = {}) {
  const group = String(input.group || '5° A').trim().slice(0, 30);
  const roster = Array.isArray(input.studentRoster) ? input.studentRoster.slice(0, 80) : [];
  const submissions = Array.isArray(input.submissions) ? input.submissions.slice(0, 160) : [];

  const aggregated = aggregateGroupWeakConcepts(roster, submissions);
  const inputHash = computeStableHash({
    group,
    rosterSize: roster.length,
    aggregated: aggregated.map((a) => ({
      c: a.concept,
      n: a.affectedStudentsCount,
      p: a.affectedPercentage,
      f: a.failedSubmissions,
    })),
    recentCount: submissions.length,
  });
  const cacheKey = buildCacheKey('group-radar', group, inputHash);

  if (!input.forceRefresh) {
    const cached = await getCachedAiResult(cacheKey);
    if (cached?.payload) {
      return {
        ...cached.payload,
        cached: true,
        cachedAt: cached.cachedAt,
      };
    }
  }

  const systemPrompt = [
    'Eres PIPO, especialista en analítica pedagógica de CodeKids para docentes.',
    'Nunca menciones modelos de IA externos. Responde en español práctico para el aula.',
    'Recibes estadísticas reales precalculadas del curso ("computedTopConcepts") y muestras de entregas fallidas.',
    'RESPETA EXACTAMENTE los valores de "affectedStudentsCount" y "affectedPercentage" provistos en "computedTopConcepts" (no inventes cifras).',
    'Describe en "dominantErrorPattern" el patrón real de error observado en cada concepto y diseña en "tenMinuteReviewActivity" una actividad concreta de repaso de exactamente 10 minutos dividida en 3 fases cronometradas.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: {
      group,
      totalStudents: roster.length,
      totalSubmissions: submissions.length,
      computedTopConcepts: aggregated,
    },
    jsonSchema: GROUP_RADAR_JSON_SCHEMA,
    zodSchema: GroupRadarOutputSchema,
    fallback: () => buildGroupRadarFallback(group, aggregated),
  });

  // Reconciliación numérica estricta para garantizar 0 alucinaciones en conteos/porcentajes
  const reconciledConcepts = aggregated.map((realItem, idx) => {
    const matched =
      data.topWeakConcepts.find(
        (c) => c.concept.toLowerCase() === realItem.concept.toLowerCase(),
      ) || data.topWeakConcepts[idx];
    return {
      concept: realItem.concept,
      affectedStudentsCount: realItem.affectedStudentsCount,
      affectedPercentage: realItem.affectedPercentage,
      severity: realItem.severity,
      dominantErrorPattern:
        matched?.dominantErrorPattern ||
        `Errores repetidos al aplicar ${realItem.concept} en retos prácticos.`,
    };
  });

  const payload = {
    ...data,
    group,
    topWeakConcepts: reconciledConcepts,
    totalStudentsAnalyzed: roster.length,
    totalSubmissionsAnalyzed: submissions.length,
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  const cacheMeta = await setCachedAiResult({
    cacheKey,
    type: 'group-radar',
    groupCode: group,
    inputHash,
    payload,
    source,
    ttlMs: RADAR_CACHE_TTL_MS,
  });

  return {
    ...payload,
    cached: false,
    cachedAt: cacheMeta.cachedAt,
  };
}

/**
 * Pre-filtro determinista de estudiantes con patrones repetidos de bloqueo.
 */
function detectBlockageCandidates(roster = [], submissions = [], missionCatalog = []) {
  const catalog = missionCatalog.length > 0 ? missionCatalog : DEFAULT_MISSIONS;
  const byStudentSkill = new Map();

  for (const sub of submissions) {
    const studentName = String(sub.studentName || '').trim();
    if (!studentName) continue;
    const skill = String(sub.skill || 'Lógica').trim();
    const score = Number(sub.score ?? 100);
    const attempts = Math.max(1, Number(sub.attempts) || 1);
    const isStruggling = sub.success === false || score < 70 || attempts >= 3;
    if (!isStruggling) continue;

    const key = `${studentName.toLowerCase()}::${skill.toLowerCase()}`;
    const entry = byStudentSkill.get(key) || {
      studentId: String(sub.studentId || ''),
      studentName,
      skill,
      exerciseTitle: String(sub.assignmentTitle || `Reto de ${skill}`),
      failedAttemptsCount: 0,
      failedSubmissionsCount: 0,
      lowestScore: 100,
      evidences: [],
      feedbacks: [],
    };
    entry.failedAttemptsCount += attempts;
    entry.failedSubmissionsCount += 1;
    entry.lowestScore = Math.min(entry.lowestScore, score);
    if (sub.assignmentTitle) entry.exerciseTitle = String(sub.assignmentTitle);
    if (sub.evidence) entry.evidences.push(String(sub.evidence).slice(0, 180));
    if (sub.feedback) entry.feedbacks.push(String(sub.feedback).slice(0, 160));
    byStudentSkill.set(key, entry);
  }

  // Respaldo con nómina cuando hay estudiantes con promedio crítico (< 65%) aún sin múltiples entregas
  for (const student of roster) {
    const score = Number(student.score ?? 80);
    if (score >= 65) continue;
    const studentName = String(student.name || '').trim();
    const skill = String(student.weak || 'Bucles').trim();
    if (!studentName) continue;
    const key = `${studentName.toLowerCase()}::${skill.toLowerCase()}`;
    if (!byStudentSkill.has(key)) {
      byStudentSkill.set(key, {
        studentId: String(student.id || ''),
        studentName,
        skill,
        exerciseTitle: `Refuerzo en ${skill}`,
        failedAttemptsCount: 3,
        failedSubmissionsCount: 2,
        lowestScore: score,
        evidences: [],
        feedbacks: [`Desempeño acumulado de ${score}% con falencia persistente en ${skill}.`],
      });
    }
  }

  const findSuggestedMissionId = (skill) => {
    const lower = skill.toLowerCase();
    const match =
      catalog.find((m) => String(m.skill || '').toLowerCase().includes(lower)) ||
      catalog.find((m) => String(m.category || '').toLowerCase().includes(lower)) ||
      catalog[0];
    return match?.id || 'loop-bridge';
  };

  return Array.from(byStudentSkill.values())
    .filter((item) => item.failedAttemptsCount >= 3 || item.failedSubmissionsCount >= 2 || item.lowestScore < 65)
    .sort((a, b) => b.failedAttemptsCount - a.failedAttemptsCount || a.lowestScore - b.lowestScore)
    .slice(0, 8)
    .map((item) => ({
      ...item,
      severity: item.failedAttemptsCount >= 4 || item.lowestScore < 55 ? 'critica' : 'preventiva',
      suggestedMissionId: findSuggestedMissionId(item.skill),
    }));
}

function buildBlockageAlertsFallback(candidates) {
  return {
    alerts: candidates.map((c) => ({
      studentId: c.studentId,
      studentName: c.studentName,
      skill: c.skill,
      exerciseTitle: c.exerciseTitle,
      failedAttemptsCount: c.failedAttemptsCount,
      severity: c.severity,
      blockageOneLiner: `Acumula ${c.failedAttemptsCount} intentos con dificultad recurrente en ${c.skill} (puntaje mín. ${c.lowestScore}%).`,
      repeatedErrorPattern:
        c.feedbacks[0] ||
        `Repite el mismo desvío lógico al construir la solución en «${c.exerciseTitle}».`,
      quickIntervention: `Dedica 2 minutos a revisar paso a paso su intento en ${c.skill} y asigna un reto guiado de nivel Inicio.`,
      suggestedMissionId: c.suggestedMissionId,
    })),
  };
}

/**
 * 2. Alertas Tempranas de Bloqueo (Detección híbrida determinista + síntesis Gemini).
 */
export async function detectStudentBlockageAlerts(input = {}) {
  const group = String(input.group || '5° A').trim().slice(0, 30);
  const roster = Array.isArray(input.studentRoster) ? input.studentRoster.slice(0, 80) : [];
  const submissions = Array.isArray(input.submissions) ? input.submissions.slice(0, 160) : [];
  const catalog = Array.isArray(input.missionCatalog) ? input.missionCatalog : DEFAULT_MISSIONS;

  const candidates = detectBlockageCandidates(roster, submissions, catalog);

  if (candidates.length === 0) {
    return {
      group,
      alerts: [],
      assistant: 'PIPO',
      source: 'pipo',
      cached: false,
      cachedAt: new Date().toISOString(),
    };
  }

  const inputHash = computeStableHash({
    group,
    candidates: candidates.map((c) => ({
      n: c.studentName,
      s: c.skill,
      a: c.failedAttemptsCount,
      l: c.lowestScore,
      e: c.evidences[0] || '',
    })),
  });
  const cacheKey = buildCacheKey('blockage-alerts', group, inputHash);

  if (!input.forceRefresh) {
    const cached = await getCachedAiResult(cacheKey);
    if (cached?.payload) {
      return {
        ...cached.payload,
        cached: true,
        cachedAt: cached.cachedAt,
      };
    }
  }

  const systemPrompt = [
    'Eres PIPO, sistema de alerta temprana docente de CodeKids.',
    'Nunca menciones modelos de IA externos. Responde en español directo y accionable.',
    'Recibes una lista filtrada de estudiantes que muestran bloqueo repetido ("candidates").',
    'Para CADA estudiante en "candidates", genera una tarjeta de alerta preservando exactamente su "studentName", "skill", "failedAttemptsCount" y "suggestedMissionId".',
    'Redacta "blockageOneLiner" en UNA SOLA LÍNEA concisa (máx 130 caracteres) describiendo el bloqueo específico, y "quickIntervention" con una acción docente ejecutable en menos de 3 minutos.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: { group, candidates },
    jsonSchema: BLOCKAGE_ALERTS_JSON_SCHEMA,
    zodSchema: BlockageAlertsOutputSchema,
    fallback: () => buildBlockageAlertsFallback(candidates),
  });

  // Reconcilia identidades y conteos reales para impedir alucinaciones
  const reconciledAlerts = candidates.map((cand, idx) => {
    const aiAlert =
      data.alerts.find(
        (a) =>
          a.studentName.toLowerCase() === cand.studentName.toLowerCase() &&
          a.skill.toLowerCase() === cand.skill.toLowerCase(),
      ) || data.alerts[idx];

    return {
      studentId: cand.studentId,
      studentName: cand.studentName,
      skill: cand.skill,
      exerciseTitle: cand.exerciseTitle,
      failedAttemptsCount: cand.failedAttemptsCount,
      severity: cand.severity,
      blockageOneLiner:
        aiAlert?.blockageOneLiner ||
        `Bloqueo repetido en ${cand.skill} tras ${cand.failedAttemptsCount} intentos.`,
      repeatedErrorPattern: aiAlert?.repeatedErrorPattern || cand.feedbacks[0] || '',
      quickIntervention:
        aiAlert?.quickIntervention ||
        `Acompaña 2 minutos en depuración paso a paso sobre ${cand.skill}.`,
      suggestedMissionId: cand.suggestedMissionId,
    };
  });

  const payload = {
    group,
    alerts: reconciledAlerts,
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  const cacheMeta = await setCachedAiResult({
    cacheKey,
    type: 'blockage-alerts',
    groupCode: group,
    inputHash,
    payload,
    source,
    ttlMs: ALERTS_CACHE_TTL_MS,
  });

  return {
    ...payload,
    cached: false,
    cachedAt: cacheMeta.cachedAt,
  };
}

const VARIATION_THEMES = [
  'Rescate en la Estación Lunar',
  'Expedición al Arrecife Coralino',
  'Laboratorio de Robótica Verde',
  'Misión en el Observatorio Andino',
  'Circuito de Energía Solar',
];

function buildExerciseVariationFallback(base, seedIndex = 0) {
  const theme = VARIATION_THEMES[seedIndex % VARIATION_THEMES.length];
  return {
    title: `${base.title.slice(0, 70)} — ${theme}`,
    instructions: `Nuevo escenario (${theme}): ${base.instructions} Comprueba tu lógica paso a paso y verifica que cumpla el mismo objetivo pedagógico en ${base.skill}.`,
    skill: base.skill,
    templateId: base.templateId,
    missionId: base.missionId,
    difficultyLevel: base.level || 'En camino',
    pedagogicalObjective: `Aplicar ${base.skill} en un contexto narrativo distinto manteniendo el mismo nivel de complejidad.`,
    narrativeTheme: theme,
    differentiationNotes: 'Permite evaluar comprensión real evitando memorización literal del enunciado original.',
    variationHighlights: [
      `Ambientación renovada: ${theme}`,
      `Mantiene el motor interactivo (${base.templateId}) y habilidad ${base.skill}`,
      'Listo para publicar o editar sin pasos adicionales',
    ],
  };
}

/**
 * 3. Generador de Variaciones de Ejercicios en formato exacto de la plataforma.
 */
export async function generateExerciseVariation(input = {}) {
  const rawTemplate = String(input.templateId || 'sequence-order').trim();
  const safeTemplateId = VALID_TEMPLATE_IDS.includes(rawTemplate) ? rawTemplate : 'sequence-order';
  const rawLevel = String(input.level || 'En camino').trim();
  const safeLevel = ['Inicio', 'En camino', 'Explorador', 'Laboratorio'].includes(rawLevel)
    ? rawLevel
    : 'En camino';

  const base = {
    assignmentId: String(input.assignmentId || input.missionId || 'custom').slice(0, 80),
    title: String(input.title || 'Ejercicio de programación').trim().slice(0, 130),
    instructions: String(
      input.instructions || 'Resuelve el reto aplicando la lógica del módulo.',
    )
      .trim()
      .slice(0, 420),
    skill: String(input.skill || 'Secuencias').trim().slice(0, 50),
    templateId: safeTemplateId,
    missionId: String(input.missionId || 'sequence-forest').trim().slice(0, 80),
    level: safeLevel,
    group: String(input.group || '5° A').trim().slice(0, 30),
    variationSeed: Math.max(0, Number(input.variationSeed) || 0),
  };

  const inputHash = computeStableHash({
    title: base.title,
    instructions: base.instructions,
    missionId: base.missionId,
    templateId: base.templateId,
    seed: base.variationSeed,
  });
  const cacheKey = buildCacheKey('exercise-variation', base.assignmentId, inputHash);

  if (!input.forceRefresh) {
    const cached = await getCachedAiResult(cacheKey);
    if (cached?.payload) {
      return {
        ...cached.payload,
        cached: true,
        cachedAt: cached.cachedAt,
      };
    }
  }

  const systemPrompt = [
    'Eres PIPO, diseñador curricular de CodeKids para docentes de programación escolar.',
    'Nunca menciones modelos de IA externos. Responde en español.',
    'Recibes un ejercicio existente de la plataforma. Debes crear UNA VARIACIÓN EQUIVALENTE: exactamente la misma dificultad, el mismo objetivo pedagógico y las mismas mecánicas del motor, pero con un contexto narrativo, título y redacción de consigna completamente renovados (para evitar copias o ofrecer práctica adicional).',
    'MUY IMPORTANTE: conserva EXACTAMENTE los valores de "skill", "templateId" y "missionId" del ejercicio original para garantizar compatibilidad total con la base de datos y los laboratorios interactivos.',
    'Incluye "variationHighlights" con 2 o 3 viñetas cortas indicando qué cambió en esta variación.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: base,
    jsonSchema: EXERCISE_VARIATION_JSON_SCHEMA,
    zodSchema: ExerciseVariationOutputSchema,
    fallback: () => buildExerciseVariationFallback(base, base.variationSeed),
  });

  // Garantiza compatibilidad estricta con retos_aula y motores interactivos
  const payload = {
    ...data,
    skill: base.skill,
    templateId: base.templateId,
    missionId: base.missionId,
    group: base.group,
    sourceAssignmentId: base.assignmentId,
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  const cacheMeta = await setCachedAiResult({
    cacheKey,
    type: 'exercise-variation',
    groupCode: base.group,
    inputHash,
    payload,
    source,
    ttlMs: VARIATION_CACHE_TTL_MS,
  });

  return {
    ...payload,
    cached: false,
    cachedAt: cacheMeta.cachedAt,
  };
}
