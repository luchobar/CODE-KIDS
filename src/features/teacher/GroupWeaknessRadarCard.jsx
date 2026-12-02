import {
  ArrowCounterClockwise,
  ChartBar,
  Clock,
  Sparkle,
  Target,
} from '@phosphor-icons/react';

const SEVERITY_LABEL = {
  alta: 'Prioridad alta',
  media: 'Refuerzo sugerido',
  baja: 'Seguimiento',
};

/**
 * Radar de Falencias Grupales: muestra los 3 conceptos críticos del grupo con porcentaje/conteo
 * y una actividad concreta de repaso de 10 minutos lista para ejecutar en clase.
 */
export default function GroupWeaknessRadarCard({
  group,
  radar,
  loading = false,
  onRefresh,
  compact = false,
}) {
  return (
    <section
      className={`ai-teacher-card ai-radar-card${compact ? ' is-compact' : ''}`}
      aria-label={`Radar de falencias grupales para ${group}`}
      aria-busy={loading}
    >
      <div className="ai-card-topbar">
        <div className="ai-card-title-wrap">
          <span className="ai-pill-tag is-blue">
            <ChartBar size={14} weight="fill" />
            <span>Radar de Falencias Grupales · {group}</span>
          </span>
          {radar?.cached && <span className="ai-pill-subtle">En caché</span>}
        </div>
        {onRefresh && (
          <button
            type="button"
            className="ai-mini-action-btn"
            disabled={loading}
            onClick={onRefresh}
          >
            <ArrowCounterClockwise size={13} weight="bold" />
            <span>{loading ? 'Analizando...' : 'Recalcular radar'}</span>
          </button>
        )}
      </div>

      {loading && !radar ? (
        <div className="ai-skeleton-stack" aria-label="Calculando radar de falencias del grupo">
          <span className="ai-skeleton-line w-85" />
          <span className="ai-skeleton-block" />
          <span className="ai-skeleton-block" />
        </div>
      ) : radar ? (
        <div className="ai-radar-content">
          <p className="ai-radar-summary">{radar.groupSummary}</p>

          <div className="ai-radar-concepts-grid">
            {(radar.topWeakConcepts || []).map((item, idx) => (
              <article
                className={`ai-radar-concept-item severity-${item.severity || 'media'}`}
                key={`${item.concept}-${idx}`}
              >
                <div className="ai-radar-concept-head">
                  <div className="ai-radar-rank-wrap">
                    <span className="ai-radar-rank">#{idx + 1}</span>
                    <b>{item.concept}</b>
                  </div>
                  <span className={`ai-severity-pill severity-${item.severity || 'media'}`}>
                    {SEVERITY_LABEL[item.severity] || 'Refuerzo'}
                  </span>
                </div>

                <div className="ai-radar-metric-row">
                  <div
                    className="ai-radar-bar-track"
                    role="progressbar"
                    aria-valuenow={item.affectedPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${item.concept}: ${item.affectedPercentage}% del grupo`}
                  >
                    <span
                      className={`ai-radar-bar-fill severity-${item.severity || 'media'}`}
                      style={{ width: `${Math.max(8, item.affectedPercentage)}%` }}
                    />
                  </div>
                  <strong className="ai-radar-pct">
                    {item.affectedPercentage}% ({item.affectedStudentsCount} est.)
                  </strong>
                </div>

                <p className="ai-radar-pattern">{item.dominantErrorPattern}</p>
              </article>
            ))}
          </div>

          {radar.tenMinuteReviewActivity && (
            <div className="ai-review-10m-box">
              <div className="ai-review-10m-head">
                <div>
                  <span className="ai-pill-tag is-lime">
                    <Clock size={13} weight="fill" />
                    <span>Actividad de repaso en clase · 10 min</span>
                  </span>
                  <h4>{radar.tenMinuteReviewActivity.title}</h4>
                </div>
                {radar.tenMinuteReviewActivity.materials && (
                  <small className="ai-review-materials">
                    Recursos: {radar.tenMinuteReviewActivity.materials}
                  </small>
                )}
              </div>

              <ol className="ai-review-timeline">
                {(radar.tenMinuteReviewActivity.timeline || []).map((slot, idx) => (
                  <li key={`${slot.minutes}-${idx}`} className="ai-review-phase">
                    <span className="ai-review-minutes">{slot.minutes}</span>
                    <div>
                      <b>{slot.phase}</b>
                      <p>{slot.teacherAction}</p>
                    </div>
                  </li>
                ))}
              </ol>

              {radar.tenMinuteReviewActivity.quickCheckQuestion && (
                <div className="ai-review-check">
                  <Target size={15} weight="duotone" />
                  <span>
                    <b>Pregunta de cierre:</b> {radar.tenMinuteReviewActivity.quickCheckQuestion}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="ai-empty-note">
          <Sparkle size={14} weight="fill" /> Aún no hay suficientes entregas en {group} para construir el radar.
        </p>
      )}
    </section>
  );
}
