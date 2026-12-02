import { Cpu, GitDiff, Lightbulb, Sparkle, Target } from '@phosphor-icons/react';

/**
 * Tarjeta de retroalimentación formativa en vivo de PIPO al ejecutar o finalizar un ejercicio.
 * Cuando hay falencias o puntaje bajo, integra botones nativos de aprendizaje activo
 * («Practicar esta falencia» y «Lo que pasó vs. Lo que debía pasar»).
 */
export default function PipoCoachCard({
  feedback,
  loading = false,
  success = false,
  onPracticeWeakness = null,
  microChallengeLoading = false,
  onToggleCauseEffect = null,
  causeEffectOpen = false,
  causeEffectLoading = false,
  extraSlot = null,
}) {
  if (!loading && !feedback?.message && !extraSlot) return null;

  const showRemediation = !loading && !success && (onPracticeWeakness || onToggleCauseEffect);

  return (
    <div className="pipo-coach-stack">
      {(loading || feedback?.message) && (
        <aside
          className={`pipo-live-feedback-card${success ? ' is-success' : ''}`}
          role="status"
          aria-live="polite"
        >
          <div className="pipo-live-avatar" aria-hidden="true">
            <Cpu size={24} weight="duotone" />
          </div>

          <div className="pipo-live-body">
            <div className="pipo-live-head">
              <span className="pipo-live-badge">
                <Sparkle size={13} weight="fill" />
                <b>Retroalimentación de PIPO</b>
              </span>
              {!loading && feedback?.strength && (
                <span className="pipo-strength-pill">{feedback.strength}</span>
              )}
            </div>

            {loading ? (
              <p className="pipo-live-message">
                PIPO está revisando tu solución línea por línea para darte una sugerencia personalizada...
              </p>
            ) : (
              <>
                <p className="pipo-live-message">{feedback.message}</p>
                {feedback.tip && (
                  <p className="pipo-live-tip">
                    <Lightbulb size={15} weight="duotone" />
                    <span>{feedback.tip}</span>
                  </p>
                )}

                {showRemediation && (
                  <div className="pipo-remediation-actions">
                    {onPracticeWeakness && (
                      <button
                        type="button"
                        className="ai-action-pill is-lime"
                        disabled={microChallengeLoading}
                        onClick={onPracticeWeakness}
                      >
                        <Target size={15} weight="fill" />
                        <span>
                          {microChallengeLoading
                            ? 'Preparando micro-reto...'
                            : 'Practicar esta falencia'}
                        </span>
                      </button>
                    )}
                    {onToggleCauseEffect && (
                      <button
                        type="button"
                        className={`ai-action-pill is-amber${causeEffectOpen ? ' is-active' : ''}`}
                        disabled={causeEffectLoading}
                        aria-expanded={causeEffectOpen}
                        onClick={onToggleCauseEffect}
                      >
                        <GitDiff size={15} weight="bold" />
                        <span>
                          {causeEffectLoading
                            ? 'Comparando pasos...'
                            : causeEffectOpen
                              ? 'Ocultar comparador'
                              : 'Lo que pasó vs. Lo que debía pasar'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      )}
      {extraSlot}
    </div>
  );
}
