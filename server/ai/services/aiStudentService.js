import {
  buildCacheKey,
  computeStableHash,
  getCachedAiResult,
  setCachedAiResult,
} from '../aiCacheStore.js';
import { askStructuredAi } from '../ollamaClient.js';
import {
  CAUSE_EFFECT_JSON_SCHEMA,
  CauseEffectOutputSchema,
  MICRO_CHALLENGE_JSON_SCHEMA,
  MicroChallengeOutputSchema,
  PROGRESSIVE_HINT_JSON_SCHEMA,
  ProgressiveHintOutputSchema,
} from '../schemas/studentSchemas.js';

const HINT_CACHE_TTL_MS = 20 * 60 * 1000;
const MICRO_CHALLENGE_TTL_MS = 15 * 60 * 1000;
const CAUSE_EFFECT_TTL_MS = 15 * 60 * 1000;

function normalizeSkillLabel(skill, language) {
  const raw = String(skill || language || 'Lógica').trim();
  return raw.slice(0, 50) || 'Lógica';
}

function buildMicroChallengeFallback(input = {}) {
  const skill = normalizeSkillLabel(input.skill, input.language);
  const lower = `${skill} ${input.errorHint || ''} ${input.codeOrBlocks || ''}`.toLowerCase();

  if (lower.includes('bucle') || lower.includes('range') || lower.includes('for') || lower.includes('repetir')) {
    return {
      conceptTag: 'Bucles y conteo',
      title: 'Mini-reto: Ajusta las repeticiones exactas',
      objective: 'Domina cuántas veces debe ejecutarse una instrucción dentro de un bucle para llegar a la meta sin pasarte ni quedarte corto.',
      interactionType: 'fill-value',
      codeContext: 'for paso in range( ___ ):\n    avanzar()  # La meta está a 3 casillas en línea recta',
      bugLineIndex: 0,
      promptQuestion: '¿Qué número debe ir dentro de range(___) para avanzar exactamente 3 casillas?',
      items: [
        { id: 'opt-2', label: '2 repeticiones', codeSnippet: 'range(2)' },
        { id: 'opt-3', label: '3 repeticiones', codeSnippet: 'range(3)' },
        { id: 'opt-5', label: '5 repeticiones', codeSnippet: 'range(5)' },
      ],
      correctOrderIds: [],
      correctItemId: 'opt-3',
      successExplanation: '¡Exacto! range(3) ejecuta avanzar() tres veces (0, 1 y 2), recorriendo justo las 3 casillas.',
      retryHint: 'Cuenta cuántas casillas separan el inicio de la meta: cada repetición mueve al robot 1 casilla.',
      estimatedSeconds: 30,
    };
  }

  if (lower.includes('condicional') || lower.includes('pared') || lower.includes('if')) {
    return {
      conceptTag: 'Condicionales (si / if)',
      title: 'Mini-reto: Corrige la decisión frente al muro',
      objective: 'Identifica qué acción debe ejecutarse dentro del bloque condicional cuando el sensor detecta un obstáculo.',
      interactionType: 'fix-bug',
      codeContext: 'if hay_pared():\n    avanzar()  # <-- Choca contra el muro\navanzar()',
      bugLineIndex: 1,
      promptQuestion: 'La línea 2 hace que el robot choque. ¿Qué instrucción debe ir dentro del condicional?',
      items: [
        { id: 'fix-turn', label: 'Girar hacia el camino libre', codeSnippet: '    girar_derecha()' },
        { id: 'fix-forward', label: 'Avanzar dos veces', codeSnippet: '    avanzar()' },
        { id: 'fix-pass', label: 'No hacer nada y seguir recto', codeSnippet: '    pass' },
      ],
      correctOrderIds: [],
      correctItemId: 'fix-turn',
      successExplanation: '¡Muy bien! Cuando hay_pared() es verdadero, primero debemos cambiar la dirección antes de avanzar.',
      retryHint: 'Piensa qué pasa si el robot tiene un muro delante y vuelve a avanzar sin girar.',
      estimatedSeconds: 35,
    };
  }

  if (lower.includes('html') || lower.includes('etiqueta') || lower.includes('<')) {
    return {
      conceptTag: 'Estructura HTML5',
      title: 'Mini-reto: Cierra correctamente la etiqueta semántica',
      objective: 'Practica la apertura y cierre correcto de etiquetas HTML5 para que el navegador renderice bien la estructura.',
      interactionType: 'fix-bug',
      codeContext: '<section>\n  <h1>Misión Estelar<h2>\n</section>',
      bugLineIndex: 1,
      promptQuestion: 'Hay un error en la etiqueta de cierre de la línea 2. ¿Cuál es la corrección exacta?',
      items: [
        { id: 'html-ok', label: 'Cerrar con </h1>', codeSnippet: '  <h1>Misión Estelar</h1>' },
        { id: 'html-bad1', label: 'Dejar sin cierre', codeSnippet: '  <h1>Misión Estelar' },
        { id: 'html-bad2', label: 'Cerrar con </section>', codeSnippet: '  <h1>Misión Estelar</section>' },
      ],
      correctOrderIds: [],
      correctItemId: 'html-ok',
      successExplanation: '¡Correcto! Toda etiqueta de apertura <h1> debe cerrarse con su par exacto </h1>.',
      retryHint: 'Observa el nombre de la etiqueta que abre el título y compárala con la etiqueta que tiene la barra "/".',
      estimatedSeconds: 30,
    };
  }

  if (lower.includes('python') || lower.includes('sangr') || lower.includes('indent') || lower.includes('return') || lower.includes('javascript') || lower.includes('js')) {
    const isJs = lower.includes('javascript') || lower.includes('js');
    return {
      conceptTag: isJs ? 'Retorno en JavaScript' : 'Sintaxis y retorno en Python',
      title: isJs ? 'Mini-reto: Devuelve el resultado en JS' : 'Mini-reto: Corrige la sangría en Python',
      objective: isJs
        ? 'Asegúrate de retornar el valor calculado para que las pruebas automáticas lo reciban.'
        : 'Aplica los dos puntos (:) y los 4 espacios de sangría obligatorios dentro de bloques Python.',
      interactionType: 'fix-bug',
      codeContext: isJs
        ? 'function duplicar(n) {\n  const res = n * 2;\n  // falta devolver res\n}'
        : 'for i in range(2):\navanzar()  # <-- Error de sangría',
      bugLineIndex: isJs ? 2 : 1,
      promptQuestion: isJs
        ? '¿Qué línea completa correctamente la función para entregar el resultado?'
        : '¿Cómo debe escribirse la línea 2 para que pertenezca al bucle for?',
      items: isJs
        ? [
            { id: 'js-ret', label: 'Retornar res', codeSnippet: '  return res;' },
            { id: 'js-log', label: 'Solo imprimir en consola', codeSnippet: '  console.log(res);' },
            { id: 'js-str', label: 'Devolver el texto "res"', codeSnippet: '  return "res";' },
          ]
        : [
            { id: 'py-ind', label: '4 espacios antes de avanzar()', codeSnippet: '    avanzar()' },
            { id: 'py-no', label: 'Sin espacios al inicio', codeSnippet: 'avanzar()' },
            { id: 'py-col', label: 'Agregar dos puntos al final', codeSnippet: 'avanzar():' },
          ],
      correctOrderIds: [],
      correctItemId: isJs ? 'js-ret' : 'py-ind',
      successExplanation: isJs
        ? '¡Genial! return entrega el valor calculado a quien llama la función.'
        : '¡Exacto! En Python, las instrucciones dentro de for o if deben llevar 4 espacios de sangría.',
      retryHint: isJs
        ? 'console.log solo muestra texto en pantalla, pero la función necesita devolver el dato con return.'
        : 'Revisa los espacios al inicio de la línea que va debajo de los dos puntos (:).',
      estimatedSeconds: 35,
    };
  }

  return {
    conceptTag: 'Orden de Secuencias',
    title: 'Mini-reto: Ordena los pasos antes de girar',
    objective: 'Refuerza el orden lógico de las instrucciones: cada paso se ejecuta de arriba hacia abajo.',
    interactionType: 'order-steps',
    codeContext: 'Meta: dar 1 paso adelante, girar a la derecha y dar el último paso.',
    bugLineIndex: 0,
    promptQuestion: 'Ordena estos 3 pasos en la secuencia exacta que debe seguir el robot:',
    items: [
      { id: 'step-2', label: 'Girar a la derecha', codeSnippet: 'girar_derecha()' },
      { id: 'step-3', label: 'Avanzar hasta la estrella', codeSnippet: 'avanzar()' },
      { id: 'step-1', label: 'Avanzar 1 paso inicial', codeSnippet: 'avanzar()' },
    ],
    correctOrderIds: ['step-1', 'step-2', 'step-3'],
    correctItemId: '',
    successExplanation: '¡Excelente! Primero avanzas a la esquina, luego giras y por último avanzas a la meta.',
    retryHint: 'Pregúntate qué pasaría si giraras antes de llegar a la esquina.',
    estimatedSeconds: 30,
  };
}

function buildProgressiveHintFallback(input = {}) {
  const level = Math.max(1, Math.min(3, Number(input.level) || 1));
  const skill = normalizeSkillLabel(input.skill, input.language);
  const language = String(input.language || skill || 'Bloques').trim();
  const code = String(input.codeOrBlocks || '').trim();
  const lines = code ? code.split(/\r?\n/).filter((l) => l.trim()) : [];
  const errorHint = String(input.errorHint || '').trim();

  if (level === 1) {
    return {
      level: 1,
      levelLabel: 'Nivel 1 · Orientación conceptual',
      headline: `Piensa en el concepto clave de ${skill}`,
      guidance: `Antes de cambiar todo tu programa en ${language}, divide la meta en micro-objetivos: identifica desde dónde arrancas, qué condición o repetición se repite y cuál es el estado final esperado.`,
      focusTarget: null,
      analogousExample: null,
      checkQuestion: '¿Puedes explicar en voz alta qué debería pasar en el primer paso de tu programa?',
    };
  }

  if (level === 2) {
    const suspectedLine = Math.max(1, Math.min(lines.length || 1, 2));
    const sampleToken = lines[suspectedLine - 1]?.slice(0, 60) || 'Bloque o línea inicial';
    return {
      level: 2,
      levelLabel: 'Nivel 2 · Revisión de tu intento actual',
      headline: 'Aquí está el punto donde se desvía tu lógica',
      guidance: errorHint
        ? `Tu intento actual reportó: «${errorHint}». Revisa específicamente si la condición, el giro o la cantidad de pasos coinciden con el tablero o los casos de prueba.`
        : `En tu intento actual (${lines.length || 0} paso(s) registrados), revisa el orden y los parámetros en torno al paso ${suspectedLine}: ahí suele originarse el desvío respecto al objetivo.`,
      focusTarget: {
        lineNumber: suspectedLine,
        blockOrToken: sampleToken,
        issueSummary: errorHint || 'Verifica parámetros, dirección de giro o sangría en este punto.',
      },
      analogousExample: null,
      checkQuestion: `Si ejecutas paso a paso hasta «${sampleToken}», ¿coincide el resultado con lo que esperabas?`,
    };
  }

  const isPython = language.toLowerCase().includes('python');
  const isHtml = language.toLowerCase().includes('html');
  const isJs = language.toLowerCase().includes('javascript') || language.toLowerCase().includes('js');

  const analogousExample = isHtml
    ? {
        scenario: 'Ejemplo análogo: crear una tarjeta de perfil con título y lista de 2 habilidades.',
        solutionSnippet: '<section>\n  <h2>Explorador</h2>\n  <ul>\n    <li>Lógica</li>\n    <li>Diseño</li>\n  </ul>\n</section>',
        whyItWorks: 'Cada etiqueta semántica abre y cierra en orden anidado correcto, por lo que el navegador reconoce la jerarquía.',
      }
    : isJs
      ? {
          scenario: 'Ejemplo análogo: sumar 10 puntos a un puntaje inicial y devolver el total.',
          solutionSnippet: 'function sumarBono(puntos) {\n  const total = puntos + 10;\n  return total;\n}',
          whyItWorks: 'Calcula el resultado en una variable clara y usa return para devolver el valor exacto a las pruebas.',
        }
      : isPython
        ? {
            scenario: 'Ejemplo análogo: mover un dron 2 casillas y girar a la derecha en un pasillo diferente.',
            solutionSnippet: 'for paso in range(2):\n    avanzar()\ngirar_derecha()',
            whyItWorks: 'El bucle for lleva dos puntos (:) y exactamente 4 espacios de sangría en avanzar(), ejecutándolo 2 veces antes de girar.',
          }
        : {
            scenario: 'Ejemplo análogo: llevar un robot 2 casillas al este y doblar al sur en otro mapa.',
            solutionSnippet: 'repetir 2 veces (avanzar) -> girar derecha -> avanzar',
            whyItWorks: 'Agrupa los pasos idénticos dentro de repetir y deja el giro fuera del bucle para cambiar de dirección solo al llegar a la esquina.',
          };

  return {
    level: 3,
    levelLabel: 'Nivel 3 · Ejemplo análogo resuelto',
    headline: 'Observa cómo se resuelve un caso parecido',
    guidance: 'Compara la estructura de este ejemplo diferente con tu ejercicio actual y adapta únicamente los valores o acciones que necesita tu misión.',
    focusTarget: null,
    analogousExample,
    checkQuestion: '¿Qué parte de este ejemplo análogo puedes adaptar ahora mismo a tu solución?',
  };
}

function buildCauseEffectFallback(input = {}) {
  const code = String(input.codeOrBlocks || '').trim();
  const errorHint = String(input.errorHint || 'El resultado final no coincidió con la meta esperada.').trim();
  const rawSteps = code
    ? code
        .split(/\r?\n|->/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4)
    : ['Inicio del programa', 'Paso de evaluación'];

  const firstStep = rawSteps[0] || 'Inicio del programa';
  const secondStep = rawSteps[1] || 'Siguiente instrucción';
  const thirdStep = rawSteps[2] || 'Resultado final';

  return {
    summary: `Tu solución avanzó bien al inicio, pero se desvió en el paso 2: ${errorHint}`,
    divergenceStepNumber: 2,
    rootCauseLabel: 'Desvío de lógica en ejecución',
    steps: [
      {
        stepNumber: 1,
        codeOrBlock: firstStep.slice(0, 100),
        whatHappened: 'El programa inicia y procesa la primera instrucción según lo escrito.',
        whatShouldHappen: 'Preparar el estado inicial correcto para continuar hacia el objetivo.',
        status: 'match',
      },
      {
        stepNumber: 2,
        codeOrBlock: secondStep.slice(0, 100),
        whatHappened: `Aquí ocurre el desvío principal: ${errorHint.slice(0, 160)}`,
        whatShouldHappen: 'Ejecutar la dirección, conteo, condición o retorno exacto que pide la consigna.',
        status: 'divergence',
      },
      {
        stepNumber: 3,
        codeOrBlock: thirdStep.slice(0, 100),
        whatHappened: 'Debido al desvío anterior, el estado final no alcanza el objetivo esperado.',
        whatShouldHappen: 'Completar la misión o superar todos los casos de prueba sin errores.',
        status: 'consequence',
      },
    ],
    fixDirection: 'Ajusta el paso marcado como «Desvío» y vuelve a ejecutar para comprobar el cambio inmediato.',
  };
}

/**
 * 1. Generador de Micro-Retos de Refuerzo Adaptativo (Estudiante).
 */
export async function generateMicroChallenge(input = {}) {
  const sanitized = {
    missionId: String(input.missionId || 'custom').slice(0, 80),
    skill: normalizeSkillLabel(input.skill, input.language),
    language: String(input.language || input.skill || 'Bloques').slice(0, 40),
    challengeTitle: String(input.challengeTitle || input.challenge || 'Ejercicio actual').slice(0, 110),
    instructions: String(input.instructions || '').slice(0, 320),
    codeOrBlocks: String(input.codeOrBlocks || '').slice(0, 1200),
    errorHint: String(input.errorHint || '').slice(0, 260),
    score: input.score !== undefined ? Number(input.score) : undefined,
    attempts: Math.max(1, Number(input.attempts) || 1),
  };

  const inputHash = computeStableHash({
    missionId: sanitized.missionId,
    skill: sanitized.skill,
    errorHint: sanitized.errorHint,
    codeOrBlocks: sanitized.codeOrBlocks,
  });
  const cacheKey = buildCacheKey('micro-challenge', sanitized.missionId, inputHash);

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
    'Eres PIPO, el diseñador pedagógico adaptativo de CodeKids para estudiantes de 8 a 15 años.',
    'Nunca menciones modelos de IA externos ni hagas preguntas tipo chat.',
    'Recibes un ejercicio fallido o con puntaje bajo, el intento real del estudiante ("codeOrBlocks") y el error ("errorHint").',
    'Genera un MICRO-RETO MÁS SENCILLO Y FOCALIZADO únicamente en el concepto específico que falló, resoluble en 30 a 60 segundos directamente en la interfaz.',
    'Elige "interactionType" entre:',
    '- "order-steps": ordenar 3 pasos/bloques (en este caso "items" debe venir en orden DESORDENADO y "correctOrderIds" debe listar todos los ids en el orden correcto).',
    '- "fix-bug": corregir una línea/bloque defectuoso mostrado en "codeContext" (indica "bugLineIndex" basado en 0 y 3 opciones en "items", con "correctItemId" apuntando al id correcto).',
    '- "fill-value": completar un valor clave faltante en "codeContext" con 3 opciones en "items" y "correctItemId".',
    'Responde exclusivamente en español claro y motivador cumpliendo estrictamente el JSON Schema.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: sanitized,
    jsonSchema: MICRO_CHALLENGE_JSON_SCHEMA,
    zodSchema: MicroChallengeOutputSchema,
    fallback: () => buildMicroChallengeFallback(sanitized),
  });

  const result = {
    ...data,
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  await setCachedAiResult({
    cacheKey,
    type: 'micro-challenge',
    inputHash,
    payload: result,
    source,
    ttlMs: MICRO_CHALLENGE_TTL_MS,
  });

  return { ...result, cached: false };
}

/**
 * 2. Sistema de Pistas Progresivas — Scaffolding de 3 niveles (Estudiante).
 */
export async function generateProgressiveHint(input = {}) {
  const level = Math.max(1, Math.min(3, Math.round(Number(input.level) || 1)));
  const sanitized = {
    level,
    missionId: String(input.missionId || 'custom').slice(0, 80),
    skill: normalizeSkillLabel(input.skill, input.language),
    language: String(input.language || input.skill || 'Bloques').slice(0, 40),
    challengeTitle: String(input.challengeTitle || input.challenge || 'Ejercicio actual').slice(0, 110),
    instructions: String(input.instructions || '').slice(0, 360),
    codeOrBlocks: String(input.codeOrBlocks || '').slice(0, 1400),
    errorHint: String(input.errorHint || '').slice(0, 260),
    attempts: Math.max(0, Number(input.attempts) || 0),
  };

  const inputHash = computeStableHash({
    missionId: sanitized.missionId,
    level: sanitized.level,
    codeOrBlocks: sanitized.codeOrBlocks,
    errorHint: sanitized.errorHint,
  });
  const cacheKey = buildCacheKey('progressive-hint', `${sanitized.missionId}-L${level}`, inputHash);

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

  const levelInstruction =
    level === 1
      ? 'NIVEL 1 (Orientación conceptual): Explica el principio lógico necesario para resolver el reto SIN revelar la respuesta ni escribir el código solución. Deja focusTarget y analogousExample en null.'
      : level === 2
        ? 'NIVEL 2 (Señalamiento del fallo lógico en el intento actual): Analiza exactamente "codeOrBlocks" y "errorHint". Indica en "focusTarget" el bloque, token o número de línea (1-based) donde está el error lógico y qué está fallando, sin escribir la solución completa. Deja analogousExample en null.'
        : 'NIVEL 3 (Ejemplo análogo resuelto): Crea en "analogousExample" un problema DIFERENTE pero de estructura lógica equivalente (distinto contexto/valores), muestra su solución corta en "solutionSnippet" y explica en "whyItWorks" por qué funciona, para que el estudiante deduzca su propia solución.';

  const systemPrompt = [
    'Eres PIPO, tutor de andamiaje pedagógico en CodeKids (8 a 15 años). Nunca menciones modelos de IA externos.',
    'Entrega una pista estructurada en español según el nivel exacto solicitado.',
    levelInstruction,
    'Incluye siempre "checkQuestion": una pregunta breve de autoverificación (no conversacional) que guíe al estudiante a probar su siguiente ajuste.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: sanitized,
    jsonSchema: PROGRESSIVE_HINT_JSON_SCHEMA,
    zodSchema: ProgressiveHintOutputSchema,
    fallback: () => buildProgressiveHintFallback(sanitized),
  });

  const normalized = {
    ...data,
    level,
    levelLabel:
      data.levelLabel ||
      (level === 1
        ? 'Nivel 1 · Orientación conceptual'
        : level === 2
          ? 'Nivel 2 · Fallo en tu intento'
          : 'Nivel 3 · Ejemplo análogo'),
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  await setCachedAiResult({
    cacheKey,
    type: 'progressive-hint',
    inputHash,
    payload: normalized,
    source,
    ttlMs: HINT_CACHE_TTL_MS,
  });

  return { ...normalized, cached: false };
}

/**
 * 3. Explicación Visual de Causa y Efecto — Comparador paso a paso (Estudiante).
 */
export async function generateCauseEffectComparison(input = {}) {
  const sanitized = {
    missionId: String(input.missionId || 'custom').slice(0, 80),
    skill: normalizeSkillLabel(input.skill, input.language),
    language: String(input.language || input.skill || 'Bloques').slice(0, 40),
    challengeTitle: String(input.challengeTitle || input.challenge || 'Ejercicio actual').slice(0, 110),
    instructions: String(input.instructions || '').slice(0, 360),
    codeOrBlocks: String(input.codeOrBlocks || '').slice(0, 1400),
    errorHint: String(input.errorHint || '').slice(0, 260),
    attempts: Math.max(1, Number(input.attempts) || 1),
  };

  const inputHash = computeStableHash({
    missionId: sanitized.missionId,
    codeOrBlocks: sanitized.codeOrBlocks,
    errorHint: sanitized.errorHint,
  });
  const cacheKey = buildCacheKey('cause-effect', sanitized.missionId, inputHash);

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
    'Eres PIPO, tutor visual de depuración en CodeKids. Nunca menciones modelos de IA externos.',
    'Construye una comparación paso a paso de "Lo que pasó vs. Lo que debía pasar" analizando "codeOrBlocks" y "errorHint".',
    'Devuelve entre 2 y 5 pasos ordenados en "steps". Marca con status="match" los pasos iniciales correctos, con status="divergence" EL PASO EXACTO donde la lógica del estudiante se desvía, y con status="consequence" el efecto posterior.',
    'En "divergenceStepNumber" coloca el número de paso exacto de la divergencia, en "rootCauseLabel" una etiqueta clara de máx 60 caracteres y en "fixDirection" una indicación directa sin regalar todo el código.',
  ].join(' ');

  const { data, source, warning } = await askStructuredAi({
    systemPrompt,
    input: sanitized,
    jsonSchema: CAUSE_EFFECT_JSON_SCHEMA,
    zodSchema: CauseEffectOutputSchema,
    fallback: () => buildCauseEffectFallback(sanitized),
  });

  const result = {
    ...data,
    assistant: 'PIPO',
    source,
    ...(warning ? { warning } : {}),
  };

  await setCachedAiResult({
    cacheKey,
    type: 'cause-effect',
    inputHash,
    payload: result,
    source,
    ttlMs: CAUSE_EFFECT_TTL_MS,
  });

  return { ...result, cached: false };
}
