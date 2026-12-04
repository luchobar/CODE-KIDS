import { useEffect, useMemo, useState } from 'react';
import { ChartBar, Coins, Lightning, Sparkle, Trophy, WarningCircle } from '@phosphor-icons/react';
import StatCard from '../../components/layout/StatCard.jsx';
import { getAllAnalyticalReports, getClassroomRanking } from '../../data/reportsRepository.js';

function buildLiveRankingFallback(group, students = []) {
  return [...students]
    .map((s) => ({
      estudiante_id: s.id ?? s.name,
      nombre: s.name || 'Estudiante',
      correo: s.email || '',
      codigo_grupo: group,
      puntos_xp: Number(s.points ?? 0),
      nivel_actual: Number(s.level ?? Math.floor(Number(s.points ?? 0) / 100) + 1),
      saldo_monedas: Number(s.coins ?? 0),
      dias_racha: Number(s.streak ?? 1),
      misiones_completadas: Number(s.completedCount ?? 0),
    }))
    .sort(
      (a, b) =>
        b.puntos_xp - a.puntos_xp ||
        b.misiones_completadas - a.misiones_completadas ||
        a.nombre.localeCompare(b.nombre),
    )
    .map((item, idx) => ({ posicion: idx + 1, ...item }));
}

function buildLiveEconomyFallback(students = []) {
  const rows = [...students]
    .map((s) => {
      const coins = Number(s.coins ?? 0);
      const xp = Number(s.points ?? 0);
      const level = Number(s.level ?? Math.floor(xp / 100) + 1);
      return {
        usuario_id: s.id ?? s.name,
        estudiante: s.name || 'Estudiante',
        correo: s.email || '',
        nivel_actual: level,
        puntos_xp: xp,
        saldo_monedas_actual: coins,
        dias_racha: Number(s.streak ?? 1),
        total_avatares_desbloqueados: 1,
        monedas_invertidas_en_tienda: 0,
        riqueza_total_generada: coins,
        total_insignias_ganadas: Math.min(4, Math.floor(Number(s.completedCount ?? 0) / 2)),
      };
    })
    .sort((a, b) => b.puntos_xp - a.puntos_xp || b.saldo_monedas_actual - a.saldo_monedas_actual);

  const totalCoins = rows.reduce((acc, r) => acc + r.saldo_monedas_actual, 0);
  const totalXp = rows.reduce((acc, r) => acc + r.puntos_xp, 0);
  return {
    rows,
    summary: {
      total_estudiantes_activos: rows.length,
      masa_monetaria_en_circulacion: totalCoins,
      monedas_gastadas_en_tienda: 0,
      promedio_monedas_por_estudiante: rows.length
        ? Number((totalCoins / rows.length).toFixed(2))
        : 0,
      xp_total_ecosistema: totalXp,
      total_desbloqueos_tienda: rows.length,
    },
  };
}

function buildLiveRiskFallback(group, submissions = [], students = [], threshold = 3.0) {
  const byStudent = new Map();
  for (const sub of submissions) {
    const key = String(sub.studentId || sub.studentName || '').trim();
    if (!key) continue;
    const list = byStudent.get(key) || [];
    list.push(sub);
    byStudent.set(key, list);
  }

  const emailByName = new Map(students.map((s) => [String(s.name || '').toLowerCase(), s.email || '']));
  const rows = [];

  for (const [key, subs] of byStudent.entries()) {
    const sample = subs[0];
    const scores5 = subs.map((s) => Number(s.score || 0) / 20);
    const avg5 = Number((scores5.reduce((a, b) => a + b, 0) / scores5.length).toFixed(2));
    if (avg5 >= threshold) continue;
    rows.push({
      aula_id: group,
      codigo_aula: group,
      nombre_aula: `Curso ${group}`,
      estudiante_id: sample.studentId || key,
      estudiante_nombre: sample.studentName || 'Estudiante',
      estudiante_correo: emailByName.get(String(sample.studentName || '').toLowerCase()) || '',
      total_entregas_evaluadas: subs.length,
      promedio_puntuacion: avg5,
      promedio_porcentaje: Number((avg5 * 20).toFixed(1)),
      intentos_en_retos: subs.reduce((acc, s) => acc + Number(s.gameOutcome?.attempts || 1), 0),
      promedio_intentos_mapa: 1,
      nivel_alerta_pedagogica:
        avg5 < 2.5 ? 'Riesgo Alto - Intervención Inmediata' : 'Riesgo Moderado - Refuerzo Guiado',
    });
  }

  return rows.sort((a, b) => a.promedio_puntuacion - b.promedio_puntuacion);
}

function buildLiveRetriesFallback(group, submissions = []) {
  const byAssignment = new Map();
  for (const sub of submissions) {
    const key = String(sub.assignmentId || sub.assignmentTitle || 'reto');
    const item = byAssignment.get(key) || {
      mision_id: key,
      titulo_ejercicio: sub.assignmentTitle || 'Reto del curso',
      mundo_titulo: `Curso ${group}`,
      habilidad: sub.skill || 'Secuencias',
      nivel_dificultad: 'Reto de aula',
      attempts: [],
    };
    item.attempts.push(Math.max(1, Number(sub.gameOutcome?.attempts || 1)));
    byAssignment.set(key, item);
  }

  return Array.from(byAssignment.values())
    .map((item) => {
      const total = item.attempts.reduce((a, b) => a + b, 0);
      const avg = Number((total / item.attempts.length).toFixed(2));
      const retries = item.attempts.reduce((acc, n) => acc + Math.max(0, n - 1), 0);
      return {
        ...item,
        estudiantes_que_intentaron: item.attempts.length,
        total_intentos_acumulados: total,
        promedio_intentos: avg,
        maximo_intentos_registrado: Math.max(...item.attempts),
        tasa_reintentos_por_estudiante: Number((retries / item.attempts.length).toFixed(2)),
      };
    })
    .sort((a, b) => b.promedio_intentos - a.promedio_intentos);
}

/**
 * Panel docente de reportes de desempeño del curso (riesgo pedagógico, reintentos, economía y ranking).
 * Combina los datos del servidor filtrados por `group` con el estado vivo del aula para reflejar
 * inmediatamente cada estudiante inscrito y cada entrega registrada.
 */
export default function SqlAnalyticalReportsPanel({ group, students = [], submissions = [] }) {
  const [activeTab, setActiveTab] = useState('risk');
  const [reports, setReports] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshReports = async () => {
    if (!group) {
      setReports(null);
      setRanking([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [repData, rankData] = await Promise.all([
        getAllAnalyticalReports({ aulaCodigo: group, threshold: 3.0 }),
        getClassroomRanking({ codigoGrupo: group }),
      ]);
      setReports(repData);
      setRanking(rankData?.ranking || []);
    } catch (err) {
      setError(err?.message || 'No fue posible cargar los reportes del curso.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshReports();
  }, [group, students.length, submissions.length]);

  const effectiveRanking = useMemo(() => {
    if (ranking.length > 0) return ranking;
    return buildLiveRankingFallback(group, students);
  }, [ranking, group, students]);

  const riskRows = useMemo(() => {
    const remote = reports?.atRiskStudents?.rows || [];
    if (remote.length > 0) return remote;
    return buildLiveRiskFallback(group, submissions, students, 3.0);
  }, [reports, group, submissions, students]);

  const retryRows = useMemo(() => {
    const remote = reports?.highRetryMissions?.rows || [];
    if (remote.length > 0) return remote;
    return buildLiveRetriesFallback(group, submissions);
  }, [reports, group, submissions]);

  const { econRows, econSummary } = useMemo(() => {
    const remoteRows = reports?.gamifiedEconomy?.rows || [];
    if (remoteRows.length > 0) {
      return {
        econRows: remoteRows,
        econSummary: reports?.gamifiedEconomy?.summary || {},
      };
    }
    const live = buildLiveEconomyFallback(students);
    return { econRows: live.rows, econSummary: live.summary };
  }, [reports, students]);

  const tabs = [
    { id: 'risk', label: `Riesgo pedagógico (< 3.0) (${riskRows.length})` },
    { id: 'retry', label: `Retos con más reintentos (${retryRows.length})` },
    { id: 'economy', label: `Economía y tienda (${econRows.length})` },
    { id: 'ranking', label: `Ranking de ${group} (${effectiveRanking.length})` },
  ];

  return (
    <section className="store-utility-card mt-lg">
      <div className="card-header-row card-header-wrap">
        <div>
          <span className="hero-eyebrow">REPORTES DE DESEMPEÑO DEL CURSO</span>
          <h3>Seguimiento de riesgo, reintentos, progreso y ranking</h3>
          <p>
            Identifica qué estudiantes necesitan apoyo prioritario, qué retos generan mayor dificultad y cómo avanza el grupo {group}.
          </p>
        </div>
        <div className="inline-actions-row">
          <button type="button" className="button-primary" onClick={refreshReports} disabled={loading}>
            <Sparkle size={15} weight="fill" />
            <span>{loading ? 'Actualizando reportes...' : 'Actualizar reportes'}</span>
          </button>
        </div>
      </div>

      <div className="challenge-skill-tabs my-md" role="tablist">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            className={
              activeTab === tab.id ? 'configurator-option-chip selected' : 'configurator-option-chip'
            }
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="auth-alert-box error mb-md" role="alert">
          <WarningCircle size={16} weight="fill" />
          <span>{error}</span>
          <button type="button" className="button-secondary-pill" onClick={refreshReports}>
            Reintentar
          </button>
        </div>
      )}

      {loading && !reports && students.length === 0 ? (
        <div className="empty-state-card" role="status">
          <Sparkle size={24} weight="duotone" />
          <h3>Cargando reportes del curso...</h3>
          <p>Recopilando el desempeño más reciente de los estudiantes de {group}.</p>
        </div>
      ) : null}

      {activeTab === 'risk' && (
        riskRows.length === 0 ? (
          <div className="empty-state-card" role="status">
            <Trophy size={24} weight="duotone" />
            <h3>Sin estudiantes en riesgo pedagógico</h3>
            <p>Ningún estudiante de {group} registra promedio inferior a 3.0 en las entregas evaluadas.</p>
          </div>
        ) : (
          <div className="result-list">
            {riskRows.map((row) => (
              <article className="submission-item-card" key={`${row.aula_id}-${row.estudiante_id}`}>
                <div className="submission-item-top">
                  <span className="student-initial-badge">
                    {String(row.estudiante_nombre || 'E').charAt(0)}
                  </span>
                  <div className="submission-item-meta">
                    <strong>
                      {row.estudiante_nombre}
                      {row.estudiante_correo ? ` (${row.estudiante_correo})` : ''}
                    </strong>
                    <small>
                      Aula {row.codigo_aula} · {row.nombre_aula} · Entregas evaluadas: {row.total_entregas_evaluadas}
                    </small>
                  </div>
                  <b className="score-pill">
                    Promedio: {row.promedio_puntuacion} / 5.0 ({row.promedio_porcentaje}%)
                  </b>
                </div>
                <div className="teacher-recommendation-box mt-xs">
                  <b>{row.nivel_alerta_pedagogica}:</b>
                  <span>
                    {' '}
                    Intentos en retos: {row.intentos_en_retos} | Promedio de intentos en mapa: {row.promedio_intentos_mapa}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {activeTab === 'retry' && (
        retryRows.length === 0 ? (
          <div className="empty-state-card" role="status">
            <ChartBar size={24} weight="duotone" />
            <h3>Sin registros de reintentos en {group} todavía</h3>
            <p>Cuando los estudiantes de {group} resuelvan misiones o retos, aparecerán aquí las tasas de reintento.</p>
          </div>
        ) : (
          <div className="result-list">
            {retryRows.map((row) => (
              <article className="submission-item-card" key={row.mision_id}>
                <div className="submission-item-top">
                  <div className="submission-item-meta">
                    <strong>{row.titulo_ejercicio}</strong>
                    <small>
                      {row.mundo_titulo} · Habilidad: {row.habilidad} · Nivel: {row.nivel_dificultad}
                    </small>
                  </div>
                  <b className="score-pill">
                    Promedio: {row.promedio_intentos} intentos (Máx: {row.maximo_intentos_registrado})
                  </b>
                </div>
                <p className="submission-evidence">
                  Estudiantes que intentaron: <b>{row.estudiantes_que_intentaron}</b> · Intentos acumulados:{' '}
                  <b>{row.total_intentos_acumulados}</b> · Promedio por alumno:{' '}
                  <b>{row.tasa_reintentos_por_estudiante}</b>
                </p>
              </article>
            ))}
          </div>
        )
      )}

      {activeTab === 'economy' && (
        <div>
          <div className="metrics-bento-grid mb-md">
            <StatCard
              icon={<Coins size={20} weight="duotone" />}
              label="Monedas en circulación"
              value={econSummary.masa_monetaria_en_circulacion ?? 0}
              note={`Promedio: ${econSummary.promedio_monedas_por_estudiante ?? 0} monedas/alumno`}
              tone="yellow"
            />
            <StatCard
              icon={<Trophy size={20} weight="duotone" />}
              label="Avatares desbloqueados"
              value={econSummary.total_desbloqueos_tienda ?? 0}
              note={`Inversión en tienda: ${econSummary.monedas_gastadas_en_tienda ?? 0} monedas`}
              tone="mint"
            />
            <StatCard
              icon={<Lightning size={20} weight="duotone" />}
              label="XP total acumulado"
              value={econSummary.xp_total_ecosistema ?? 0}
              note={`${econSummary.total_estudiantes_activos ?? 0} estudiantes de ${group}`}
              tone="blue"
            />
          </div>
          {econRows.length === 0 ? (
            <div className="empty-state-card" role="status">
              <Coins size={24} weight="duotone" />
              <h3>Sin estudiantes inscritos en {group}</h3>
              <p>Inscribe estudiantes en {group} para ver sus balances de monedas, XP y avatares.</p>
            </div>
          ) : (
            <div className="result-list">
              {econRows.map((row) => (
                <article className="submission-item-card" key={row.usuario_id}>
                  <div className="submission-item-top">
                    <span className="student-initial-badge">{String(row.estudiante || 'E').charAt(0)}</span>
                    <div className="submission-item-meta">
                      <strong>
                        {row.estudiante} (Nvl. {row.nivel_actual})
                      </strong>
                      <small>
                        {row.correo} · {row.puntos_xp} XP · Racha: {row.dias_racha} días
                      </small>
                    </div>
                    <b className="score-pill high">
                      Saldo: {row.saldo_monedas_actual} 🪙 | Avatares: {row.total_avatares_desbloqueados}
                    </b>
                  </div>
                  <p className="submission-evidence">
                    Monedas invertidas en tienda: <b>{row.monedas_invertidas_en_tienda}</b> · Riqueza total generada:{' '}
                    <b>{row.riqueza_total_generada}</b> · Insignias: <b>{row.total_insignias_ganadas}</b>
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'ranking' && (
        effectiveRanking.length === 0 ? (
          <div className="empty-state-card" role="status">
            <Trophy size={24} weight="duotone" />
            <h3>Sin estudiantes en el ranking de {group}</h3>
            <p>Inscribe estudiantes en este curso para visualizar la tabla de clasificación.</p>
          </div>
        ) : (
          <div className="result-list">
            {effectiveRanking.map((row) => (
              <article className="submission-item-card" key={row.estudiante_id}>
                <div className="submission-item-top">
                  <span className="student-initial-badge">#{row.posicion}</span>
                  <div className="submission-item-meta">
                    <strong>{row.nombre}</strong>
                    <small>
                      {row.correo ? `${row.correo} · ` : ''}Nivel {row.nivel_actual} · {row.misiones_completadas} misiones completadas
                    </small>
                  </div>
                  <b className="score-pill high">
                    {row.puntos_xp} XP · {row.saldo_monedas} 🪙
                  </b>
                </div>
              </article>
            ))}
          </div>
        )
      )}
    </section>
  );
}
