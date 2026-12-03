import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  courseBelongsToTeacher,
  filterCoursesForTeacher,
} from '../classroomStats.js';
import { DEFAULT_COURSES } from '../seedData.js';
import { repairMojibake } from '../textEncoding.js';

describe('Aislamiento de cursos por docente (Modelo Colegio)', () => {
  const profeAlex = { id: 4, email: 'alex.profe@codekids.edu.co', role: 'teacher' };
  const profeMaria = { id: 99, email: 'maria.profe@colegio.edu.co', role: 'teacher' };
  const profeCarlos = { id: 105, email: 'carlos.profe@colegio.edu.co', role: 'teacher' };

  const allCourses = [
    ...DEFAULT_COURSES,
    {
      id: 10,
      codigoGrupo: '7° A',
      nombre: 'Grado 7° A - Robótica',
      anioEscolar: 2026,
      docenteId: 99,
      docenteEmail: 'maria.profe@colegio.edu.co',
    },
    {
      id: 11,
      codigoGrupo: '8° C',
      nombre: 'Grado 8° C - Python',
      anioEscolar: 2026,
      docenteId: 105,
      docenteEmail: 'carlos.profe@colegio.edu.co',
    },
  ];

  it('Profe Alex solo ve sus cursos (5° A y 6° B) y no los de María ni Carlos', () => {
    const visible = filterCoursesForTeacher(allCourses, profeAlex);
    assert.deepEqual(
      visible.map((c) => c.codigoGrupo),
      ['5° A', '6° B'],
    );
  });

  it('Profe María solo ve su curso (7° A) y no los de Alex ni Carlos', () => {
    const visible = filterCoursesForTeacher(allCourses, profeMaria);
    assert.deepEqual(
      visible.map((c) => c.codigoGrupo),
      ['7° A'],
    );
  });

  it('Un docente nuevo que no ha creado cursos recibe lista vacía (0 cursos)', () => {
    const profeNuevo = { id: 200, email: 'nuevo.docente@colegio.edu.co', role: 'teacher' };
    const visible = filterCoursesForTeacher(allCourses, profeNuevo);
    assert.deepEqual(visible, []);
  });

  it('Cursos legados sin metadatos de propietario no se filtran a otros docentes', () => {
    const legacyCourse = { id: 1, codigoGrupo: '5° A', nombre: 'Grado 5° A' };
    assert.equal(courseBelongsToTeacher(legacyCourse, profeAlex), true);
    assert.equal(courseBelongsToTeacher(legacyCourse, profeMaria), false);
    assert.equal(courseBelongsToTeacher(legacyCourse, profeCarlos), false);
  });

  it('repairMojibake restaura textos UTF-8 corruptos (CP437/Latin1) sin alterar texto sano', () => {
    const corrupted =
      '≡ƒôí Misi├│n: Limpiar la Matriz de Frecuencias. Crea una lista vac├¡a, recorre cada n├║mero y valida cada se├▒al v├ílida.';
    const expected =
      '📡 Misión: Limpiar la Matriz de Frecuencias. Crea una lista vacía, recorre cada número y valida cada señal válida.';
    assert.equal(repairMojibake(corrupted), expected);
    assert.equal(repairMojibake(expected), expected);
  });
});
