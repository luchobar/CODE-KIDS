import {
  ArrowCounterClockwise,
  Check,
  CheckCircle,
  Plus,
  Siren,
  WarningOctagon,
} from '@phosphor-icons/react';

/**
 * Panel de Alertas Tempranas de Bloqueo para el docente.
 * Destaca estudiantes que repiten el mismo patrón de error con bloqueo en 1 línea
 * e intervención inmediata accionable.
 */
export default function StudentBlockageAlertsCard({
  group,
  alerts = [],
  dismissedCount = 0,
  loading = false,
  onRefresh,
  onDismiss,
  onRestoreDismissed,
  onAssignSupport,
}) {
  return (
    <section
      className="ai-teacher-card ai-alerts-card"
      aria-label={`Alertas tempranas de bloqueo en ${group}`}
      aria-busy={loading}
    >
      <div className="ai-card-topbar">
        <div className="ai-card-title-wrap">
          <span className="ai-pill-tag is-danger">
            <Siren size={14} weight="fill" />
            <span>Alertas Tempranas de Bloqueo · {group}</span>
          </span>
          {alerts.length > 0 && (
            <span className="ai-alert-count-badge">{alerts.length} activa(s)</span>
          )}
        </div>

        <div className="ai-card-topbar-actions">
          {dismissedCount > 0 && onRestoreDismissed && (
            <button
              type="button"
              className="ai-mini-action-btn"
              onClick={onRestoreDismissed}
            >
              <span>Mostrar atendidas ({dismissedCount})</span>
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              className="ai-mini-action-btn"
              disabled={loading}
              onClick={onRefresh}
            >
              <ArrowCounterClockwise size={13} weight="bold" />
              <span>{loading ? 'Revisando...' : 'Actualizar'}</span>
            </button>
          )}
        </div>
      </div>

      {loading && alerts.length === 0 ? (
        <div className="ai-skeleton-stack" aria-label="Analizando bloqueos estudiantiles">
          <span className="ai-skeleton-line w-70" />
          <span className="ai-skeleton-block" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="ai-alerts-empty" role="status">
          <CheckCircle size={20} weight="fill" />
          <div>
            <b>Sin bloqueos repetitivos detectados en {group}</b>
            <p>Ningún estudiante acumula múltiples intentos fallidos con el mismo patrón en este momento.</p>
          </div>
        </div>
      ) : (
        <div className="ai-alerts-grid">
          {alerts.map((alert) => {
            const alertKey = `${group}::${alert.studentName}::${alert.skill}`;
            return (
              <article
                key={alertKey}
                className={`ai-blockage-alert-item severity-${alert.severity || 'preventiva'}`}
              >
                <div className="ai-alert-head">
                  <div className="ai-alert-student">
                    <span className="ai-alert-avatar">{alert.studentName.charAt(0)}</span>
                    <div>
                      <strong>{alert.studentName}</strong>
                      <small>
                        {alert.skill} · {alert.failedAttemptsCount} intentos fallidos
                      </small>
                    </div>
                  </div>
                  <span className={`ai-severity-pill severity-${alert.severity === 'critica' ? 'alta' : 'media'}`}>
                    <WarningOctagon size={12} weight="fill" />
                    {alert.severity === 'critica' ? 'Bloqueo crítico' : 'Alerta temprana'}
                  </span>
                </div>

                <p className="ai-alert-oneliner">{alert.blockageOneLiner}</p>

                <div className="ai-alert-intervention">
                  <b>Intervención rápida:</b>
                  <span>{alert.quickIntervention}</span>
                </div>

                <div className="ai-alert-actions">
                  {onAssignSupport && (
                    <button
                      type="button"
                      className="ai-action-pill is-lime"
                      onClick={() => onAssignSupport(alert)}
                    >
                      <Plus size={14} weight="bold" />
                      <span>Preparar refuerzo</span>
                    </button>
                  )}
                  {onDismiss && (
                    <button
                      type="button"
                      className="ai-mini-action-btn"
                      onClick={() => onDismiss(alertKey)}
                    >
                      <Check size={13} weight="bold" />
                      <span>Marcar atendida</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
