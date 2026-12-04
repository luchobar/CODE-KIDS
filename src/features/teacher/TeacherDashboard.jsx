import { useMemo, useState } from 'react';
import {
  GraduationCap,
  NotePencil,
  Plus,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react';
import StatCard from '../../components/layout/StatCard.jsx';
import { SAMPLE_STUDENTS } from '../../domain/gamificationCatalog.js';
import { useTeacherInsights } from '../../hooks/useTeacherInsights.js';
import { useTeacherAiUtilities } from '../../hooks/useTeacherAiUtilities.js';
import AssignmentResultsPanel from './AssignmentResultsPanel.jsx';
import CreateAssignmentPanel from './CreateAssignmentPanel.jsx';
import CreateCourseCard from './CreateCourseCard.jsx';
import ExerciseVariationPreview from './ExerciseVariationPreview.jsx';
import GroupWeaknessRadarCard from './GroupWeaknessRadarCard.jsx';
import SqlAnalyticalReportsPanel from './SqlAnalyticalReportsPanel.jsx';
import StudentBlockageAlertsCard from './StudentBlockageAlertsCard.jsx';
import StudentDirectoryCard from './StudentDirectoryCard.jsx';
import TeacherAiInsightsPanel from './TeacherAiInsightsPanel.jsx';
import TeacherPedagogyGuide from './TeacherPedagogyGuide.jsx';

/**
 * Consola docente multi-vista (modelo colegio):
 * cada docente accede únicamente a los cursos que ha creado y solo puede
 * inscribir estudiantes, publicar retos y ver analítica dentro de sus propios cursos.
 */
export default function TeacherDashboard({
  state,
  courses = [],
  dbStudents = [],
  enrollmentsByGroup = {},
  onCreateCourse,
  onToggleEnrollment,
  onBulkEnrollAll,
  onCreate,
  onUpdateAssignment,
  onDeleteAssignment,
  onGradeSubmission,
  remoteExpansion = null,
  activeTab,
  onTabChange,
  selectedGroup,
  onSelectGroup,
}) {
  const courseList = Array.isArray(courses) ? courses : [];
  const hasCourses = courseList.length > 0;
  const [fallbackGroup, setFallbackGroup] = useState(courseList[0]?.codigoGrupo || '');
  const [fallbackTab, setFallbackTab] = useState('overview');
  const [draftExercise, setDraftExercise] = useState(null);
  const [assignedProposalIds, setAssignedProposalIds] = useState([]);

  const rawGroup = selectedGroup || fallbackGroup;
  const group = hasCourses
    ? courseList.some((c) => c.codigoGrupo === rawGroup)
      ? rawGroup
      : courseList[0].codigoGrupo
    : '';

  const setGroup = (nextGroup) => {
    if (onSelectGroup) onSelectGroup(nextGroup);
    else setFallbackGroup(nextGroup);
  };

  const currentTab = activeTab || fallbackTab;
  const changeTab = (nextTab) => {
    if (onTabChange) onTabChange(nextTab);
    else setFallbackTab(nextTab);
  };

  const allStudents = dbStudents.length > 0 ? dbStudents : SAMPLE_STUDENTS;
  const ownedCourseCodes = useMemo(
    () => courseList.map((c) => c.codigoGrupo),
    [courseList],
  );
  const enrolledIdsInCurrentGroup = group ? enrollmentsByGroup[group] || [] : [];

  const enrolledDbStudents = useMemo(
    () =>
      group
        ? allStudents.filter((student) =>
            enrolledIdsInCurrentGroup.some((id) => String(id) === String(student.id)),
          )
        : [],
    [allStudents, enrolledIdsInCurrentGroup, group],
  );

  const groupAssignments = useMemo(
    () => (group ? (state.assignments || []).filter((assignment) => assignment.group === group) : []),
    [state.assignments, group],
  );

  const groupSubmissions = useMemo(
    () =>
      group
        ? (state.submissions || [])
            .filter((submission) => submission.group === group)
            .sort((a, b) => b.createdAt - a.createdAt)
        : [],
    [state.submissions, group],
  );

  const visibleStudents = useMemo(() => {
    if (!group) return [];
    const submissionStudents = [...new Set(groupSubmissions.map((s) => s.studentName))].map(
      (name) => {
        const rows = groupSubmissions.filter((s) => s.studentName === name);
        const skillScores = Object.entries(
          rows.reduce(
            (scores, row) => ({ ...scores, [row.skill]: [...(scores[row.skill] || []), row.score] }),
            {},
          ),
        )
          .map(([skill, values]) => [
            skill,
            Math.round(values.reduce((sum, val) => sum + val, 0) / values.length),
          ])
          .sort((a, b) => a[1] - b[1]);

        return {
          name,
          group,
          score: Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length),
          weak: skillScores[0]?.[0] || 'Bucles',
        };
      },
    );

    return [
      ...enrolledDbStudents.map((base) => {
        const sub = submissionStudents.find((s) => s.name === base.name);
        return sub ? { ...base, score: sub.score, weak: sub.weak, group } : { ...base, group };
      }),
      ...submissionStudents.filter((sub) => !enrolledDbStudents.some((base) => base.name === sub.name)),
    ];
  }, [enrolledDbStudents, groupSubmissions, group]);

  const { aiInsights, aiStatus, teacherFocus, setTeacherFocus, reloadInsights } = useTeacherInsights({
    group,
    visibleStudents,
    groupSubmissions,
    groupAssignments,
    remoteExpansion,
  });

  const teacherAi = useTeacherAiUtilities({
    group,
    visibleStudents,
    groupSubmissions,
    remoteExpansion,
  });
  const [variationTargetExercise, setVariationTargetExercise] = useState(null);

  const handleRequestVariation = (exercise) => {
    setVariationTargetExercise(exercise);
    teacherAi.requestExerciseVariation(exercise, { nextSeed: false });
  };

  const handleAssignBlockageSupport = (alert) => {
    setDraftExercise({
      missionId: alert.suggestedMissionId || 'loop-bridge',
      skill: alert.skill,
      title: `Refuerzo focalizado en ${alert.skill} (${alert.studentName})`,
      instructions: `Actividad guiada para destrabar: ${alert.blockageOneLiner} Recomendación: ${alert.quickIntervention}`,
      updatedAt: Date.now(),
    });
    changeTab('assignments');
  };

  const handleAssignProposal = async (proposal, proposalKey) => {
    if (!group) return;
    await onCreate({
      title: proposal.title,
      instructions: proposal.instructions,
      skill: proposal.skill,
      templateId: proposal.templateId,
      missionId: proposal.missionId,
      group,
    });
    setAssignedProposalIds((current) => [...new Set([...current, proposalKey])]);
  };

  const handleCustomizeProposal = (proposal) => {
    setDraftExercise({
      missionId: proposal.missionId,
      skill: proposal.skill,
      title: proposal.title,
      instructions: proposal.instructions,
      updatedAt: Date.now(),
    });
    changeTab('assignments');
  };

  const currentCourseMeta = courseList.find((c) => c.codigoGrupo === group);

  const renderNoCourseNotice = (description) => (
    <div className="dark-empty-card" role="status">
      <GraduationCap size={32} weight="duotone" />
      <h3>Aún no has creado ningún curso</h3>
      <p>{description}</p>
      <button
        type="button"
        className="button-primary"
        onClick={() => changeTab('courses')}
      >
        <Plus size={15} weight="bold" />
        <span>Crear mi primer curso</span>
      </button>
    </div>
  );

  return (
    <main id="top" className="apple-page">
      <div key={currentTab} className="view-stage-panel">
        {currentTab === 'overview' && (
          <div className="portal-tab-stack">
            <section className="product-tile-light teacher-hero-tile compact-portal-hero">
              <div className="tile-container split-hero-grid">
                <div className="split-hero-copy">
                  <span className="hero-eyebrow">PANEL DOCENTE | {state.user.name.toUpperCase()}</span>
                  <h1 className="hero-display">Gestión de aula sin fricciones.</h1>
                  <p className="hero-lead">
                    {hasCourses ? (
                      <>
                        Supervisa tu curso <b>{group}</b>, administra matrículas y publica actividades interactivas de programación.
                      </>
                    ) : (
                      <>
                        Crea tu primer curso para comenzar a inscribir estudiantes, publicar actividades y activar el seguimiento inteligente de PIPO.
                      </>
                    )}
                  </p>
                  <div className="teacher-hero-actions">
                    <button
                      type="button"
                      className={hasCourses ? 'button-secondary-pill' : 'button-primary'}
                      onClick={() => changeTab('courses')}
                    >
                      <Plus size={15} weight="bold" />
                      <span>{hasCourses ? 'Crear curso / Inscribir' : 'Crear mi primer curso'}</span>
                    </button>
                    {hasCourses && (
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => changeTab('assignments')}
                      >
                        <NotePencil size={15} weight="bold" />
                        <span>Asignar actividad</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="split-hero-visual">
                  <img
                    className="product-render-shadow hero-product-image"
                    src="/images/teacher-studio.png"
                    alt="Aula interactiva CodeKids con bloques de programación y robot Pipo"
                    width="960"
                    height="720"
                  />
                </div>
              </div>
            </section>

            <section className="product-tile-parchment">
              <div className="tile-container">
                <div className="metrics-bento-grid">
                  <StatCard
                    icon={<GraduationCap size={22} weight="regular" />}
                    label="Mis cursos"
                    value={courseList.length}
                    note={
                      hasCourses
                        ? currentCourseMeta?.nombre || `Curso ${group}`
                        : 'Solo ves los cursos que tú creas'
                    }
                    tone="lav"
                  />
                  <StatCard
                    icon={<UsersThree size={22} weight="regular" />}
                    label={hasCourses ? `Inscritos en ${group}` : 'Estudiantes inscritos'}
                    value={enrolledDbStudents.length}
                    note={
                      hasCourses
                        ? `De ${allStudents.length} estudiantes registrados`
                        : 'Crea un curso para inscribir estudiantes'
                    }
                    tone="blue"
                  />
                  <StatCard
                    icon={<NotePencil size={22} weight="regular" />}
                    label="Actividades"
                    value={groupAssignments.length}
                    note={hasCourses ? `Asignadas a ${group}` : 'Sin cursos activos todavía'}
                    tone="mint"
                  />
                </div>

                {hasCourses ? (
                  <>
                    <div className="roster-header-bar">
                      <div>
                        <h2 className="display-lg">Avance de tu curso {group}</h2>
                        <p className="body-copy">
                          Seguimiento individual de desempeño promedio y habilidad prioritaria a reforzar.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="button-secondary-pill"
                        onClick={() => changeTab('analytics')}
                      >
                        <Sparkle size={15} weight="fill" />
                        <span>Ver analítica e IA</span>
                      </button>
                    </div>

                    {visibleStudents.length ? (
                      <div className="student-roster-cards">
                        {visibleStudents.map((student) => (
                          <article className="roster-student-card" key={student.id || student.name}>
                            <div className="roster-student-head">
                              <span className="student-initial-badge">{student.name.charAt(0)}</span>
                              <div>
                                <h3>{student.name}</h3>
                                <small>
                                  Curso {group}
                                  {student.email ? ` · ${student.email}` : ''}
                                </small>
                              </div>
                              <strong className="roster-score-number">{student.score || 78}%</strong>
                            </div>
                            <div className="roster-student-meta">
                              <span>Falencia a reforzar: {student.weak || 'Bucles'}</span>
                              <span>{(student.score || 78) > 80 ? 'En camino' : 'Requiere refuerzo'}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="dark-empty-card" role="status">
                        <UsersThree size={28} weight="regular" />
                        <p>
                          Aún no hay estudiantes inscritos en {group}. Ve a «Cursos» para inscribirlos en un clic.
                        </p>
                      </div>
                    )}

                    <StudentBlockageAlertsCard
                      group={group}
                      alerts={teacherAi.alerts}
                      dismissedCount={teacherAi.dismissedCount}
                      loading={teacherAi.alertsLoading}
                      onRefresh={teacherAi.reloadAlerts}
                      onDismiss={teacherAi.dismissAlert}
                      onRestoreDismissed={teacherAi.restoreDismissedAlerts}
                      onAssignSupport={handleAssignBlockageSupport}
                    />
                  </>
                ) : (
                  renderNoCourseNotice(
                    'Cada docente gestiona únicamente sus propios cursos. Crea tu primer curso para poder agregar a tus estudiantes y hacer seguimiento a su progreso.',
                  )
                )}

                <TeacherPedagogyGuide />
              </div>
            </section>
          </div>
        )}

        {currentTab === 'courses' && (
          <section className="product-tile-parchment">
            <div className="tile-container">
              <div className="subsection-header">
                <span className="hero-eyebrow">🏫 ADMINISTRACIÓN DE MIS CURSOS</span>
                <h2 className="display-lg">
                  {hasCourses ? `Mis cursos y matrícula (${group})` : 'Crea tu primer curso'}
                </h2>
                <p className="body-copy">
                  Crea tus propios cursos escolares y matricula estudiantes únicamente en los cursos que tú administras.
                </p>
              </div>
              <div className="teacher-courses-management-grid">
                <CreateCourseCard
                  allStudents={allStudents}
                  onCreateCourse={onCreateCourse}
                  onCourseCreated={setGroup}
                />
                {hasCourses ? (
                  <StudentDirectoryCard
                    group={group}
                    teacherCourseCodes={ownedCourseCodes}
                    allStudents={allStudents}
                    enrolledDbStudents={enrolledDbStudents}
                    enrolledIdsInCurrentGroup={enrolledIdsInCurrentGroup}
                    enrollmentsByGroup={enrollmentsByGroup}
                    onToggleEnrollment={onToggleEnrollment}
                    onBulkEnrollAll={onBulkEnrollAll}
                  />
                ) : (
                  <section className="store-utility-card db-students-enrollment-card" role="status">
                    <div className="card-header-row">
                      <div>
                        <h3>Directorio de estudiantes</h3>
                        <p>
                          Primero crea un curso en el panel de la izquierda. Solo podrás inscribir o retirar estudiantes dentro de los cursos creados por ti.
                        </p>
                      </div>
                      <UsersThree size={24} weight="duotone" />
                    </div>
                    <div className="empty-state-card">
                      <GraduationCap size={28} weight="duotone" />
                      <h3>Sin curso seleccionado todavía</h3>
                      <p>
                        Al crear tu curso, podrás elegir y gestionar inmediatamente la lista de estudiantes matriculados en él.
                      </p>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </section>
        )}

        {currentTab === 'assignments' && (
          <section className="product-tile-parchment">
            <div className="tile-container">
              <div className="subsection-header">
                <span className="hero-eyebrow">📝 GESTIÓN DE RETOS Y ENTREGAS</span>
                <h2 className="display-lg">
                  {hasCourses ? `Actividades para ${group}` : 'Actividades de tus cursos'}
                </h2>
                <p className="body-copy">
                  Publica nuevos retos de bloques o código escrito, edita consignas y califica entregas de tus cursos.
                </p>
              </div>
              {hasCourses ? (
                <>
                  <div className="teacher-workflow-grid" id="create-exercise">
                    <CreateAssignmentPanel
                      group={group}
                      courses={courseList}
                      onCreate={onCreate}
                      draftExercise={draftExercise}
                      remoteExpansion={remoteExpansion}
                      onRequestVariation={handleRequestVariation}
                      variationLoading={teacherAi.variationLoading}
                    />
                    <AssignmentResultsPanel
                      submissions={groupSubmissions}
                      assignments={groupAssignments}
                      onUpdateAssignment={onUpdateAssignment}
                      onDeleteAssignment={onDeleteAssignment}
                      onGradeSubmission={onGradeSubmission}
                      onRequestVariation={handleRequestVariation}
                      variationLoadingId={
                        teacherAi.variationLoading ? teacherAi.variationSourceId : ''
                      }
                    />
                  </div>

                  <ExerciseVariationPreview
                    group={group}
                    variation={teacherAi.variation}
                    loading={teacherAi.variationLoading}
                    onPublishNow={onCreate}
                    onLoadIntoEditor={(generated) => {
                      setDraftExercise({
                        missionId: generated.missionId,
                        skill: generated.skill,
                        title: generated.title,
                        instructions: generated.instructions,
                        updatedAt: Date.now(),
                      });
                      teacherAi.clearVariation();
                    }}
                    onRegenerate={
                      variationTargetExercise
                        ? () =>
                            teacherAi.requestExerciseVariation(variationTargetExercise, {
                              nextSeed: true,
                            })
                        : null
                    }
                    onClose={teacherAi.clearVariation}
                  />
                </>
              ) : (
                renderNoCourseNotice(
                  'Necesitas crear al menos un curso propio antes de publicar o revisar actividades.',
                )
              )}
            </div>
          </section>
        )}

        {currentTab === 'analytics' && (
          <section className="product-tile-dark">
            <div className="tile-container">
              {hasCourses ? (
                <>
                  <div className="roster-header-bar">
                    <div>
                      <span className="hero-eyebrow">📊 ANALÍTICA PEDAGÓGICA E IA</span>
                      <h2 className="display-lg">Diagnóstico del curso {group}</h2>
                      <p className="lead-subcopy">
                        Radar grupal, alertas tempranas de bloqueo, diagnóstico especializado de PIPO y reportes clave del curso.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => reloadInsights(teacherFocus)}
                      disabled={aiStatus === 'loading'}
                    >
                      <Sparkle size={16} weight="fill" />
                      <span>
                        {aiStatus === 'loading'
                          ? 'PIPO analizando el curso...'
                          : 'Generar diagnóstico con PIPO'}
                      </span>
                    </button>
                  </div>

                  <div className="ai-teacher-analytics-stack">
                    <GroupWeaknessRadarCard
                      group={group}
                      radar={teacherAi.radar}
                      loading={teacherAi.radarLoading}
                      onRefresh={teacherAi.reloadRadar}
                    />

                    <StudentBlockageAlertsCard
                      group={group}
                      alerts={teacherAi.alerts}
                      dismissedCount={teacherAi.dismissedCount}
                      loading={teacherAi.alertsLoading}
                      onRefresh={teacherAi.reloadAlerts}
                      onDismiss={teacherAi.dismissAlert}
                      onRestoreDismissed={teacherAi.restoreDismissedAlerts}
                      onAssignSupport={handleAssignBlockageSupport}
                    />
                  </div>

                  <TeacherAiInsightsPanel
                    group={group}
                    teacherFocus={teacherFocus}
                    onTeacherFocusChange={setTeacherFocus}
                    onRequestFocus={(focus) => {
                      setTeacherFocus(focus);
                      reloadInsights(focus);
                    }}
                    aiInsights={aiInsights}
                    aiStatus={aiStatus}
                    groupAssignments={groupAssignments}
                    assignedProposalIds={assignedProposalIds}
                    onAssignProposal={handleAssignProposal}
                    onCustomizeProposal={handleCustomizeProposal}
                  />

                  <SqlAnalyticalReportsPanel
                    group={group}
                    students={enrolledDbStudents}
                    submissions={groupSubmissions}
                  />
                </>
              ) : (
                renderNoCourseNotice(
                  'Crea tu primer curso e inscribe estudiantes para activar el Radar de Falencias, Alertas de Bloqueo y reportes de desempeño.',
                )
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
