import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchExerciseVariation,
  fetchGroupWeaknessRadar,
  fetchStudentBlockageAlerts,
} from '../data/aiRepository.js';
import { buildTeacherActivitiesCatalog } from '../domain/progressRules.js';

const LOCAL_CACHE_PREFIX = 'codekids-teacher-ai-cache-v1:';
const LOCAL_DISMISSED_KEY = 'codekids-teacher-dismissed-alerts-v1';

function readLocalJson(key, fallback = null) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Silencioso si storage no está disponible.
  }
}

function buildLocalRadarFallback(group, visibleStudents, groupSubmissions) {
  const total = Math.max(1, visibleStudents.length);
  const counts = {};
  visibleStudents.forEach((s) => {
    const skill = s.weak || 'Bucles';
    counts[skill] = (counts[skill] || 0) + 1;
  });
  groupSubmissions.forEach((sub) => {
    if (sub.score < 80 || sub.gameOutcome?.success === false) {
      const skill = sub.skill || 'Bucles';
      counts[skill] = Math.max(counts[skill] || 0, 1);
    }
  });
  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([concept, count]) => {
      const pct = Math.min(100, Math.round((count / total) * 100));
      return {
        concept,
        affectedStudentsCount: count,
        affectedPercentage: pct,
        dominantErrorPattern: `Se observan errores recurrentes en ${concept} al estructurar la solución.`,
        severity: pct >= 50 ? 'alta' : pct >= 25 ? 'media' : 'baja',
      };
    });

  const mainSkill = top[0]?.concept || 'Bucles';
  return {
    group,
    groupSummary: `Resumen local de ${group}: ${mainSkill} concentra la mayor oportunidad de mejora.`,
    topWeakConcepts: top.length
      ? top
      : [
          {
            concept: 'Bucles',
            affectedStudentsCount: 1,
            affectedPercentage: Math.round((1 / total) * 100),
            dominantErrorPattern: 'Conteo de iteraciones y sangría.',
            severity: 'media',
          },
        ],
    tenMinuteReviewActivity: {
      title: `Repaso relámpago de ${mainSkill} (10 min)`,
      targetConcepts: top.map((t) => t.concept),
      materials: 'Tablero del aula y ejemplo breve',
      timeline: [
        {
          minutes: 'Min 0–3',
          phase: 'Detectar el error',
          teacherAction: `Presenta un reto breve de ${mainSkill} con 1 fallo deliberado.`,
        },
        {
          minutes: 'Min 3–7',
          phase: 'Ajuste en parejas',
          teacherAction: 'Los estudiantes proponen el ajuste exacto y justifican su cambio.',
        },
        {
          minutes: 'Min 7–10',
          phase: 'Cierre y reto',
          teacherAction: 'Valida la corrección grupal y abre el ejercicio individual.',
        },
      ],
      quickCheckQuestion: `¿Qué paso debemos comprobar primero al resolver un reto de ${mainSkill}?`,
    },
    source: 'local',
    cachedAt: new Date().toISOString(),
  };
}

function buildLocalAlertsFallback(group, visibleStudents, groupSubmissions) {
  const alerts = [];
  const seen = new Set();

  for (const sub of groupSubmissions) {
    const attempts = Number(sub.gameOutcome?.attempts || 1);
    const struggling = sub.score < 70 || sub.gameOutcome?.success === false || attempts >= 3;
    if (!struggling) continue;
    const key = `${sub.studentName}::${sub.skill}`;
    if (seen.has(key)) continue;
    seen.add(key);
    alerts.push({
      studentId: String(sub.studentId || ''),
      studentName: sub.studentName,
      skill: sub.skill || 'Bucles',
      exerciseTitle: sub.assignmentTitle || 'Reto del grupo',
      failedAttemptsCount: Math.max(attempts, 3),
      severity: sub.score < 55 || attempts >= 4 ? 'critica' : 'preventiva',
      blockageOneLiner: `Repite dificultad en ${sub.skill || 'lógica'} (${sub.score}%, ${attempts} intentos).`,
      repeatedErrorPattern: sub.feedback || '',
      quickIntervention: `Revisa paso a paso su último intento en ${sub.skill || 'esta habilidad'} durante 2 minutos.`,
      suggestedMissionId: 'loop-bridge',
    });
  }

  for (const st of visibleStudents) {
    if ((st.score ?? 80) >= 65) continue;
    const key = `${st.name}::${st.weak || 'Bucles'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    alerts.push({
      studentId: String(st.id || ''),
      studentName: st.name,
      skill: st.weak || 'Bucles',
      exerciseTitle: `Refuerzo en ${st.weak || 'Bucles'}`,
      failedAttemptsCount: 3,
      severity: (st.score ?? 80) < 55 ? 'critica' : 'preventiva',
      blockageOneLiner: `Promedio bajo (${st.score}%) con bloqueo persistente en ${st.weak || 'Bucles'}.`,
      repeatedErrorPattern: '',
      quickIntervention: `Asigna un reto nivel Inicio de ${st.weak || 'Bucles'} con acompañamiento inicial.`,
      suggestedMissionId: 'loop-bridge',
    });
  }

  return {
    group,
    alerts: alerts.slice(0, 6),
    source: 'local',
    cachedAt: new Date().toISOString(),
  };
}

/**
 * Hook que gestiona las 3 utilidades docentes con Gemini Structured Outputs:
 * 1) Radar de Falencias Grupales (con caché local + servidor).
 * 2) Alertas Tempranas de Bloqueo (con descarte persistido).
 * 3) Generador de Variaciones de Ejercicios.
 */
export function useTeacherAiUtilities({
  group,
  visibleStudents = [],
  groupSubmissions = [],
  remoteExpansion = null,
}) {
  const [radar, setRadar] = useState(null);
  const [radarLoading, setRadarLoading] = useState(false);

  const [alertsData, setAlertsData] = useState(null);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [dismissedAlertKeys, setDismissedAlertKeys] = useState(() =>
    readLocalJson(LOCAL_DISMISSED_KEY, []),
  );

  const [variation, setVariation] = useState(null);
  const [variationLoading, setVariationLoading] = useState(false);
  const [variationSourceId, setVariationSourceId] = useState('');
  const [variationSeed, setVariationSeed] = useState(0);

  const radarAbortRef = useRef(null);
  const alertsAbortRef = useRef(null);
  const variationAbortRef = useRef(null);

  const buildGroupPayload = useCallback(
    (forceRefresh = false) => ({
      group,
      forceRefresh,
      studentRoster: visibleStudents.map((s) => ({
        id: s.id,
        name: s.name,
        score: s.score,
        weak: s.weak,
      })),
      submissions: groupSubmissions.map((row) => ({
        studentId: row.studentId,
        studentName: row.studentName,
        assignmentTitle: row.assignmentTitle,
        skill: row.skill,
        score: row.score,
        attempts: row.gameOutcome?.attempts || 1,
        success: Boolean(row.gameOutcome?.success),
        evidence: row.response || row.gameOutcome?.evidence || '',
        feedback: row.feedback || '',
      })),
      missionCatalog: buildTeacherActivitiesCatalog(remoteExpansion).map((m) => ({
        id: m.id,
        templateId: m.templateId,
        skill: m.skill,
        category: m.category,
        level: m.level,
        name: m.name,
        exerciseTitle: m.exerciseTitle,
        instructions: m.instructions,
      })),
    }),
    [group, visibleStudents, groupSubmissions, remoteExpansion],
  );

  const loadRadar = useCallback(
    async ({ forceRefresh = false } = {}) => {
      if (!group) {
        setRadar(null);
        setRadarLoading(false);
        return null;
      }
      const cacheKey = `${LOCAL_CACHE_PREFIX}radar:${group}:${visibleStudents.length}:${groupSubmissions.length}`;
      if (!forceRefresh) {
        const localCached = readLocalJson(cacheKey);
        if (localCached && Date.now() - (localCached._savedAt || 0) < 10 * 60 * 1000) {
          setRadar(localCached.data);
          return localCached.data;
        }
      }

      radarAbortRef.current?.abort();
      const controller = new AbortController();
      radarAbortRef.current = controller;
      setRadarLoading(true);

      try {
        const data = await fetchGroupWeaknessRadar(buildGroupPayload(forceRefresh), {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return null;
        setRadar(data);
        writeLocalJson(cacheKey, { _savedAt: Date.now(), data });
        return data;
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return null;
        const fallback = buildLocalRadarFallback(group, visibleStudents, groupSubmissions);
        setRadar(fallback);
        return fallback;
      } finally {
        if (!controller.signal.aborted) setRadarLoading(false);
      }
    },
    [group, visibleStudents, groupSubmissions, buildGroupPayload],
  );

  const loadAlerts = useCallback(
    async ({ forceRefresh = false } = {}) => {
      if (!group) {
        setAlertsData(null);
        setAlertsLoading(false);
        return null;
      }
      const cacheKey = `${LOCAL_CACHE_PREFIX}alerts:${group}:${visibleStudents.length}:${groupSubmissions.length}`;
      if (!forceRefresh) {
        const localCached = readLocalJson(cacheKey);
        if (localCached && Date.now() - (localCached._savedAt || 0) < 5 * 60 * 1000) {
          setAlertsData(localCached.data);
          return localCached.data;
        }
      }

      alertsAbortRef.current?.abort();
      const controller = new AbortController();
      alertsAbortRef.current = controller;
      setAlertsLoading(true);

      try {
        const data = await fetchStudentBlockageAlerts(buildGroupPayload(forceRefresh), {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return null;
        setAlertsData(data);
        writeLocalJson(cacheKey, { _savedAt: Date.now(), data });
        return data;
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return null;
        const fallback = buildLocalAlertsFallback(group, visibleStudents, groupSubmissions);
        setAlertsData(fallback);
        return fallback;
      } finally {
        if (!controller.signal.aborted) setAlertsLoading(false);
      }
    },
    [group, visibleStudents, groupSubmissions, buildGroupPayload],
  );

  useEffect(() => {
    loadRadar({ forceRefresh: false });
    loadAlerts({ forceRefresh: false });
    return () => {
      radarAbortRef.current?.abort();
      alertsAbortRef.current?.abort();
    };
  }, [group, visibleStudents.length, groupSubmissions.length]);

  useEffect(
    () => () => {
      variationAbortRef.current?.abort();
    },
    [],
  );

  const dismissAlert = useCallback((alertKey) => {
    setDismissedAlertKeys((prev) => {
      const next = Array.from(new Set([...prev, alertKey])).slice(-80);
      writeLocalJson(LOCAL_DISMISSED_KEY, next);
      return next;
    });
  }, []);

  const restoreDismissedAlerts = useCallback(() => {
    setDismissedAlertKeys([]);
    writeLocalJson(LOCAL_DISMISSED_KEY, []);
  }, []);

  const requestExerciseVariation = useCallback(
    async (exercise, { nextSeed = false } = {}) => {
      const seed = nextSeed ? variationSeed + 1 : 0;
      setVariationSeed(seed);
      setVariationSourceId(String(exercise?.id || exercise?.missionId || 'custom'));
      variationAbortRef.current?.abort();
      const controller = new AbortController();
      variationAbortRef.current = controller;
      setVariationLoading(true);

      try {
        const data = await fetchExerciseVariation(
          {
            assignmentId: exercise.id || exercise.missionId,
            title: exercise.title || exercise.exerciseTitle || exercise.name,
            instructions: exercise.instructions || exercise.description || '',
            skill: exercise.skill || 'Secuencias',
            templateId: exercise.templateId || 'sequence-order',
            missionId: exercise.missionId || exercise.id || 'sequence-forest',
            level: exercise.level || 'En camino',
            group,
            variationSeed: seed,
            forceRefresh: nextSeed,
          },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return null;
        setVariation(data);
        return data;
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return null;
        const fallback = {
          title: `${exercise.title || exercise.exerciseTitle || 'Reto'} (Variación ${seed + 1})`,
          instructions: `Escenario alternativo: ${exercise.instructions || ''} Aplica el mismo principio lógico de ${exercise.skill || 'programación'} en esta nueva misión.`,
          skill: exercise.skill || 'Secuencias',
          templateId: exercise.templateId || 'sequence-order',
          missionId: exercise.missionId || exercise.id || 'sequence-forest',
          difficultyLevel: exercise.level || 'En camino',
          pedagogicalObjective: `Consolidar ${exercise.skill || 'lógica'} con un enunciado distinto.`,
          narrativeTheme: 'Expedición Alternativa CodeKids',
          differentiationNotes: 'Generado en respaldo local listo para asignar o ajustar.',
          variationHighlights: [
            'Mantiene el mismo motor interactivo y dificultad',
            'Cambia el enunciado para evaluar comprensión real',
          ],
          group,
          source: 'local',
        };
        setVariation(fallback);
        return fallback;
      } finally {
        if (!controller.signal.aborted) setVariationLoading(false);
      }
    },
    [group, variationSeed],
  );

  const clearVariation = useCallback(() => {
    variationAbortRef.current?.abort();
    setVariation(null);
    setVariationSourceId('');
    setVariationLoading(false);
  }, []);

  const visibleAlerts = (alertsData?.alerts || []).filter((alert) => {
    const key = `${group}::${alert.studentName}::${alert.skill}`;
    return !dismissedAlertKeys.includes(key);
  });

  const dismissedCount = (alertsData?.alerts || []).length - visibleAlerts.length;

  return {
    // Radar Grupal
    radar,
    radarLoading,
    reloadRadar: () => loadRadar({ forceRefresh: true }),
    // Alertas de Bloqueo
    alerts: visibleAlerts,
    dismissedCount,
    alertsLoading,
    alertsMeta: alertsData,
    reloadAlerts: () => loadAlerts({ forceRefresh: true }),
    dismissAlert,
    restoreDismissedAlerts,
    // Variaciones
    variation,
    variationLoading,
    variationSourceId,
    requestExerciseVariation,
    clearVariation,
  };
}
