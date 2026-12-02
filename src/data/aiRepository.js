import { postAiEndpoint } from './httpClient.js';

/**
 * Solicita la ruta de aprendizaje adaptativa del estudiante al tutor IA.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchStudentAdaptiveRoute(payload, options) {
  return postAiEndpoint('/student-route', payload, options);
}

/**
 * Solicita retroalimentación corta del robot tutor Pipo tras ejecutar bloques.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchPipoCoachFeedback(payload, options) {
  return postAiEndpoint('/coach', payload, options);
}

/**
 * Solicita el análisis pedagógico del curso y propuestas de ejercicios para el docente.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchTeacherInsights(payload, options) {
  return postAiEndpoint('/teacher-insights', payload, options);
}

/**
 * Evalúa la entrega de una misión escolar usando el servicio IA.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function evaluateAssignmentWithAi(payload, options) {
  return postAiEndpoint('/evaluate', payload, options);
}

/**
 * Genera un micro-reto de refuerzo adaptativo enfocado en la falencia detectada.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchMicroChallenge(payload, options) {
  return postAiEndpoint('/student/micro-challenge', payload, options);
}

/**
 * Solicita una pista progresiva de andamiaje (Nivel 1, 2 o 3) analizando el intento actual.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchProgressiveHint(payload, options) {
  return postAiEndpoint('/student/progressive-hint', payload, options);
}

/**
 * Solicita el comparador visual paso a paso «Lo que pasó vs. Lo que debía pasar».
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchCauseEffectComparison(payload, options) {
  return postAiEndpoint('/student/cause-effect', payload, options);
}

/**
 * Solicita el Radar de Falencias Grupales (Top 3 conceptos + actividad de 10 minutos).
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchGroupWeaknessRadar(payload, options) {
  return postAiEndpoint('/teacher/group-radar', payload, options);
}

/**
 * Solicita las Alertas Tempranas de Bloqueo detectadas para el grupo activo.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchStudentBlockageAlerts(payload, options) {
  return postAiEndpoint('/teacher/blockage-alerts', payload, options);
}

/**
 * Genera una variación equivalente de un ejercicio existente en formato nativo de la plataforma.
 * @param {Record<string, unknown>} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export function fetchExerciseVariation(payload, options) {
  return postAiEndpoint('/teacher/exercise-variation', payload, options);
}
