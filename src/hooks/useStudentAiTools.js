import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCauseEffectComparison,
  fetchMicroChallenge,
  fetchProgressiveHint,
} from '../data/aiRepository.js';

function buildClientHintFallback(context, level) {
  const skill = String(context?.skill || context?.language || 'Lógica');
  const errorHint = String(context?.errorHint || '').trim();
  const code = String(context?.codeOrBlocks || '').trim();
  const lines = code ? code.split(/\r?\n/).filter((l) => l.trim()) : [];

  if (level === 1) {
    return {
      level: 1,
      levelLabel: 'Nivel 1 · Orientación conceptual',
      headline: `Enfócate en el objetivo de ${skill}`,
      guidance:
        'Divide el recorrido o función en partes pequeñas: verifica el estado inicial, qué paso se repite o qué condición debes comprobar antes de avanzar.',
      focusTarget: null,
      analogousExample: null,
      checkQuestion: '¿Qué debería hacer el programa en su primer paso?',
      source: 'local',
    };
  }
  if (level === 2) {
    return {
      level: 2,
      levelLabel: 'Nivel 2 · Revisión de tu intento',
      headline: 'Revisa el punto de desvío en tu código actual',
      guidance: errorHint
        ? `Detectamos este síntoma: «${errorHint}». Revisa ese paso exacto y comprueba parámetros, sangría o sentido de giro.`
        : `Tu intento tiene ${lines.length || 0} paso(s). Ejecuta paso a paso y verifica dónde cambia el resultado frente a la meta.`,
      focusTarget: {
        lineNumber: Math.max(1, Math.min(lines.length || 1, 2)),
        blockOrToken: lines[0]?.slice(0, 60) || 'Bloque inicial',
        issueSummary: errorHint || 'Comprueba el orden lógico o la condición de este bloque.',
      },
      analogousExample: null,
      checkQuestion: '¿Coincide ese bloque con lo que el reto necesita en ese instante?',
      source: 'local',
    };
  }
  return {
    level: 3,
    levelLabel: 'Nivel 3 · Ejemplo análogo resuelto',
    headline: 'Aplica la misma idea desde un ejemplo parecido',
    guidance:
      'Observa cómo se resuelve un escenario distinto y adapta solo los datos o instrucciones de tu misión.',
    focusTarget: null,
    analogousExample: {
      scenario: 'Ejemplo análogo: repetir una acción 2 veces y luego cambiar de dirección.',
      solutionSnippet: 'for paso in range(2):\n    avanzar()\ngirar_derecha()',
      whyItWorks:
        'El bloque repetitivo agrupa las acciones idénticas con 4 espacios de sangría y el giro queda al final.',
    },
    checkQuestion: '¿Qué parte de este patrón puedes adaptar ahora mismo?',
    source: 'local',
  };
}

function buildClientMicroChallengeFallback(context) {
  const skill = String(context?.skill || 'Lógica');
  return {
    conceptTag: skill,
    title: `Mini-reto de refuerzo: ${skill}`,
    objective: 'Practica el concepto clave con una versión más corta antes de reintentar tu misión.',
    interactionType: 'order-steps',
    codeContext: 'Ordena los pasos de forma lógica para completar el recorrido.',
    bugLineIndex: 0,
    promptQuestion: 'Ordena estos 3 pasos de arriba hacia abajo en el orden correcto:',
    items: [
      { id: 's2', label: 'Girar hacia el camino libre', codeSnippet: 'girar_derecha()' },
      { id: 's3', label: 'Avanzar hasta la meta', codeSnippet: 'avanzar()' },
      { id: 's1', label: 'Avanzar al punto de giro', codeSnippet: 'avanzar()' },
    ],
    correctOrderIds: ['s1', 's2', 's3'],
    correctItemId: '',
    successExplanation: '¡Excelente! Ordenar cada paso antes de girar evita desvíos.',
    retryHint: 'Piensa qué acción debe ocurrir primero para llegar a la esquina.',
    estimatedSeconds: 30,
    source: 'local',
  };
}

function buildClientCauseEffectFallback(context) {
  const errorHint = String(context?.errorHint || 'El resultado final no alcanzó la meta.').trim();
  const code = String(context?.codeOrBlocks || '').trim();
  const parts = code
    ? code
        .split(/\r?\n|->/)
        .map((s) => s.trim())
        .filter(Boolean)
    : ['Inicio del intento', 'Paso evaluado'];
  return {
    summary: `Tu intento arrancó correctamente pero se desvió en el paso 2: ${errorHint}`,
    divergenceStepNumber: 2,
    rootCauseLabel: 'Punto de desvío detectado',
    steps: [
      {
        stepNumber: 1,
        codeOrBlock: (parts[0] || 'Inicio').slice(0, 90),
        whatHappened: 'El programa inicia ejecutando tu primera instrucción.',
        whatShouldHappen: 'Establecer el punto de partida correcto.',
        status: 'match',
      },
      {
        stepNumber: 2,
        codeOrBlock: (parts[1] || 'Instrucción clave').slice(0, 90),
        whatHappened: errorHint.slice(0, 180),
        whatShouldHappen: 'Cumplir la dirección, conteo, condición o retorno esperado.',
        status: 'divergence',
      },
      {
        stepNumber: 3,
        codeOrBlock: (parts[2] || 'Cierre').slice(0, 90),
        whatHappened: 'El programa finaliza lejos del resultado objetivo.',
        whatShouldHappen: 'Alcanzar la meta y superar la validación.',
        status: 'consequence',
      },
    ],
    fixDirection: 'Corrige el paso señalado en «Desvío» y vuelve a ejecutar.',
    source: 'local',
  };
}

/**
 * Hook unificado para las 3 utilidades activas de IA del estudiante:
 * 1) Pistas Progresivas de 3 niveles con caché de sesión.
 * 2) Generador de Micro-Retos de Refuerzo adaptativos.
 * 3) Explicación Visual de Causa y Efecto («Lo que pasó vs. Lo que debía pasar»).
 */
export function useStudentAiTools(missionKey = '') {
  const [hintsByLevel, setHintsByLevel] = useState({});
  const [activeHintLevel, setActiveHintLevel] = useState(0);
  const [hintLoadingLevel, setHintLoadingLevel] = useState(0);
  const [hintError, setHintError] = useState('');

  const [microChallenge, setMicroChallenge] = useState(null);
  const [microChallengeLoading, setMicroChallengeLoading] = useState(false);
  const [microChallengeOpen, setMicroChallengeOpen] = useState(false);

  const [causeEffect, setCauseEffect] = useState(null);
  const [causeEffectLoading, setCauseEffectLoading] = useState(false);
  const [causeEffectOpen, setCauseEffectOpen] = useState(false);

  const hintSessionCacheRef = useRef(new Map());
  const hintAbortRef = useRef(null);
  const microAbortRef = useRef(null);
  const causeAbortRef = useRef(null);

  const resetAllTools = useCallback(() => {
    hintAbortRef.current?.abort();
    microAbortRef.current?.abort();
    causeAbortRef.current?.abort();
    setHintsByLevel({});
    setActiveHintLevel(0);
    setHintLoadingLevel(0);
    setHintError('');
    setMicroChallenge(null);
    setMicroChallengeLoading(false);
    setMicroChallengeOpen(false);
    setCauseEffect(null);
    setCauseEffectLoading(false);
    setCauseEffectOpen(false);
  }, []);

  useEffect(() => {
    resetAllTools();
  }, [missionKey, resetAllTools]);

  useEffect(
    () => () => {
      hintAbortRef.current?.abort();
      microAbortRef.current?.abort();
      causeAbortRef.current?.abort();
    },
    [],
  );

  const requestHintLevel = useCallback(async (level, context) => {
    const safeLevel = Math.max(1, Math.min(3, Number(level) || 1));
    const cacheKey = `${context?.missionId || 'm'}::L${safeLevel}::${String(
      context?.codeOrBlocks || '',
    ).trim()}::${String(context?.errorHint || '').trim()}`;

    setActiveHintLevel(safeLevel);
    setHintError('');

    if (hintSessionCacheRef.current.has(cacheKey)) {
      const cached = hintSessionCacheRef.current.get(cacheKey);
      setHintsByLevel((prev) => ({ ...prev, [safeLevel]: cached }));
      setHintLoadingLevel(0);
      return cached;
    }

    hintAbortRef.current?.abort();
    const controller = new AbortController();
    hintAbortRef.current = controller;
    setHintLoadingLevel(safeLevel);

    try {
      const data = await fetchProgressiveHint(
        { ...context, level: safeLevel },
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return null;
      hintSessionCacheRef.current.set(cacheKey, data);
      setHintsByLevel((prev) => ({ ...prev, [safeLevel]: data }));
      return data;
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return null;
      const fallback = buildClientHintFallback(context, safeLevel);
      setHintsByLevel((prev) => ({ ...prev, [safeLevel]: fallback }));
      return fallback;
    } finally {
      if (!controller.signal.aborted) {
        setHintLoadingLevel(0);
      }
    }
  }, []);

  const hideHints = useCallback(() => {
    hintAbortRef.current?.abort();
    setActiveHintLevel(0);
    setHintLoadingLevel(0);
  }, []);

  const requestMicroChallenge = useCallback(async (context, { forceRefresh = false } = {}) => {
    microAbortRef.current?.abort();
    const controller = new AbortController();
    microAbortRef.current = controller;
    setMicroChallengeOpen(true);
    setMicroChallengeLoading(true);

    try {
      const data = await fetchMicroChallenge(
        { ...context, forceRefresh },
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return null;
      setMicroChallenge(data);
      return data;
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return null;
      const fallback = buildClientMicroChallengeFallback(context);
      setMicroChallenge(fallback);
      return fallback;
    } finally {
      if (!controller.signal.aborted) {
        setMicroChallengeLoading(false);
      }
    }
  }, []);

  const closeMicroChallenge = useCallback(() => {
    setMicroChallengeOpen(false);
  }, []);

  const requestCauseEffect = useCallback(async (context, { open = true } = {}) => {
    causeAbortRef.current?.abort();
    const controller = new AbortController();
    causeAbortRef.current = controller;
    if (open) setCauseEffectOpen(true);
    setCauseEffectLoading(true);

    try {
      const data = await fetchCauseEffectComparison(context, { signal: controller.signal });
      if (controller.signal.aborted) return null;
      setCauseEffect(data);
      return data;
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return null;
      const fallback = buildClientCauseEffectFallback(context);
      setCauseEffect(fallback);
      return fallback;
    } finally {
      if (!controller.signal.aborted) {
        setCauseEffectLoading(false);
      }
    }
  }, []);

  const toggleCauseEffect = useCallback(
    async (context) => {
      if (causeEffectOpen) {
        setCauseEffectOpen(false);
        return;
      }
      if (causeEffect) {
        setCauseEffectOpen(true);
        return;
      }
      await requestCauseEffect(context, { open: true });
    },
    [causeEffectOpen, causeEffect, requestCauseEffect],
  );

  const resetAttemptArtifacts = useCallback(() => {
    setCauseEffect(null);
    setCauseEffectOpen(false);
    setMicroChallenge(null);
    setMicroChallengeOpen(false);
  }, []);

  return {
    // Pistas 3 niveles
    hintsByLevel,
    activeHintLevel,
    activeHintData: activeHintLevel ? hintsByLevel[activeHintLevel] || null : null,
    hintLoadingLevel,
    hintError,
    requestHintLevel,
    hideHints,
    // Micro-Reto
    microChallenge,
    microChallengeLoading,
    microChallengeOpen,
    requestMicroChallenge,
    closeMicroChallenge,
    // Causa y Efecto
    causeEffect,
    causeEffectLoading,
    causeEffectOpen,
    requestCauseEffect,
    toggleCauseEffect,
    // Limpieza
    resetAllTools,
    resetAttemptArtifacts,
  };
}
