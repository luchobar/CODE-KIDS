import { DEFAULT_DIAGNOSTIC_SCORES, parsePositiveIntId } from './seedData.js';
import { readClassroomCache } from './storageStore.js';
import { supabase } from './supabaseClient.js';

const DEMO_TEACHER_ID = '4';
const DEMO_TEACHER_EMAIL = 'alex.profe@codekids.edu.co';
const LEGACY_DEMO_GROUPS = new Set(['5° a', '6° b']);

/**
 * Determina si un curso pertenece estrictamente al docente autenticado (modelo colegio).
 * Un docente solo accede y gestiona los cursos que él mismo creó.
 * @param {Record<string, any> | null | undefined} course
 * @param {{ id?: unknown, email?: string, role?: string } | null | undefined} teacherUser
 * @returns {boolean}
 */
export function courseBelongsToTeacher(course, teacherUser) {
  if (!course || !teacherUser) return false;
  if (teacherUser.role === 'admin') return true;

  const teacherEmail = String(teacherUser.email || '').trim().toLowerCase();
  const teacherId =
    teacherUser.id !== undefined && teacherUser.id !== null
      ? String(teacherUser.id).trim()
      : '';

  const courseEmail = String(course.docenteEmail || '').trim().toLowerCase();
  const courseDocenteId =
    course.docenteId !== undefined && course.docenteId !== null
      ? String(course.docenteId).trim()
      : '';

  if (courseEmail && teacherEmail) {
    return courseEmail === teacherEmail;
  }

  if (courseDocenteId && teacherId) {
    return courseDocenteId === teacherId;
  }

  // Compatibilidad con cachés antiguos donde 5° A y 6° B no guardaban docenteId:
  // solo pertenecen al docente semilla (Profe Alex), nunca a otros docentes registrados.
  const code = String(course.codigoGrupo || '').trim().toLowerCase();
  if (!courseEmail && !courseDocenteId && LEGACY_DEMO_GROUPS.has(code)) {
    return teacherEmail === DEMO_TEACHER_EMAIL || teacherId === DEMO_TEACHER_ID;
  }

  return false;
}

/**
 * Filtra la lista de cursos devolviendo únicamente los que pertenecen al docente actual.
 * @param {Array<Record<string, any>>} courses
 * @param {{ id?: unknown, email?: string, role?: string } | null | undefined} teacherUser
 */
export function filterCoursesForTeacher(courses = [], teacherUser) {
  if (!Array.isArray(courses) || !teacherUser) return [];
  return courses.filter((course) => courseBelongsToTeacher(course, teacherUser));
}

/**
 * Calcula promedio diagnóstico y habilidad prioritaria de refuerzo para un estudiante.
 * @param {Record<string, any>} student
 */
export function computeStudentStats(student) {
  const scoresObj = student.scores || { ...DEFAULT_DIAGNOSTIC_SCORES };
  const entries = Object.entries(scoresObj);
  const avgScore = entries.length
    ? Math.round(entries.reduce((sum, [, val]) => sum + Number(val || 0), 0) / entries.length)
    : 75;
  const weakest = entries.length
    ? [...entries].sort((a, b) => Number(a[1]) - Number(b[1]))[0][0]
    : 'Bucles';

  return {
    ...student,
    score: avgScore,
    weak: weakest,
  };
}

/**
 * Deduce la plantilla de ejercicio según prefijo de misión, habilidad o plantilla almacenada.
 */
export function inferTemplateIdFromMission(missionId = '', skill = '', dbPlantilla = '') {
  if (missionId.startsWith('python-') || missionId.startsWith('py-') || skill === 'Python') {
    return 'python-code';
  }
  if (missionId.startsWith('html-') || skill === 'HTML5') {
    return 'html-markup';
  }
  if (missionId.startsWith('js-') || skill === 'JavaScript') {
    return 'javascript-script';
  }
  if (dbPlantilla) return dbPlantilla;
  if (skill === 'Bucles') return 'loop-count';
  if (skill === 'Condicionales') return 'if-choice';
  return 'sequence-order';
}

/**
 * Resuelve dinámicamente el ID de aula (`aulas.id`) a partir del código de grupo.
 * @param {string} codigoGrupo
 * @param {Array<{ id?: number, codigoGrupo?: string }>} [courses]
 * @returns {number | null}
 */
export function resolveAulaIdByGroup(codigoGrupo, courses = null) {
  const cleanCode = String(codigoGrupo || '').trim().toLowerCase();
  if (!cleanCode) return null;

  const courseList = Array.isArray(courses) && courses.length
    ? courses
    : readClassroomCache().courses || [];
  const matched = courseList.find(
    (c) => String(c.codigoGrupo || '').trim().toLowerCase() === cleanCode,
  );

  const validId = parsePositiveIntId(matched?.id);
  if (validId !== null) return validId;

  if (cleanCode === '5° a') return 1;
  if (cleanCode === '6° b') return 2;
  return null;
}

/**
 * Resuelve el ID real de docente en Supabase buscando primero por ID y luego por correo.
 * @param {unknown} preferredId
 * @param {string} [preferredEmail]
 */
export async function resolveTeacherUserId(preferredId, preferredEmail = '') {
  const parsedId = parsePositiveIntId(preferredId);
  if (!supabase) return parsedId || 4;

  if (parsedId !== null) {
    const { data: found } = await supabase
      .from('usuarios')
      .select('id')
      .eq('id', parsedId)
      .maybeSingle();
    if (found?.id) return Number(found.id);
  }

  const normalizedEmail = String(preferredEmail || '').trim().toLowerCase();
  if (normalizedEmail) {
    const { data: foundByEmail } = await supabase
      .from('usuarios')
      .select('id')
      .ilike('correo', normalizedEmail)
      .maybeSingle();
    if (foundByEmail?.id) return Number(foundByEmail.id);
  }

  const { data: teacherRow } = await supabase
    .from('usuarios')
    .select('id')
    .eq('rol', 'docente')
    .order('id', { ascending: true })
    .limit(1)
    .maybeSingle();
  return teacherRow?.id ? Number(teacherRow.id) : 4;
}

/**
 * Obtiene o crea el aula correspondiente a `codigoGrupo` en Supabase validando propiedad docente.
 */
export async function ensureAulaIdForGroup(
  codigoGrupo,
  nombreCurso = '',
  preferredDocenteId,
  preferredDocenteEmail = '',
) {
  if (!supabase) return null;
  const cleanCode = String(codigoGrupo || '').trim();
  if (!cleanCode) return null;

  const docenteId = await resolveTeacherUserId(preferredDocenteId, preferredDocenteEmail);

  const { data: existing } = await supabase
    .from('aulas')
    .select('id, codigo_grupo, nombre, docente_id')
    .eq('codigo_grupo', cleanCode)
    .maybeSingle();

  if (existing?.id) {
    if (existing.docente_id && Number(existing.docente_id) !== Number(docenteId)) {
      throw new Error(
        `El código de curso «${cleanCode}» ya pertenece a otro docente. Elige un código diferente.`,
      );
    }
    return Number(existing.id);
  }

  const { data: inserted, error } = await supabase
    .from('aulas')
    .insert({
      codigo_grupo: cleanCode,
      codigo_acceso: cleanCode,
      nombre: nombreCurso?.trim() || `Curso ${cleanCode}`,
      nombre_grupo: nombreCurso?.trim() || `Curso ${cleanCode}`,
      docente_id: docenteId,
      anio_escolar: 2026,
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo registrar el curso en el servidor.');
  }

  return inserted?.id ? Number(inserted.id) : null;
}
