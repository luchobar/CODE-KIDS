import {
  BookOpenText,
  Crosshair,
  Lightbulb,
  Sparkle,
  X,
} from '@phosphor-icons/react';

const HINT_LEVELS = [
  { level: 1, shortLabel: 'Nivel 1 · Concepto', icon: Lightbulb },
  { level: 2, shortLabel: 'Nivel 2 · Tu fallo', icon: Crosshair },
  { level: 3, shortLabel: 'Nivel 3 · Ejemplo análogo', icon: BookOpenText },
];

/**
 * Control interactivo de Pistas Progresivas de 3 niveles (scaffolding en tiempo real con Gemini/PIPO).
 * Sin chat ni texto libre: el estudiante avanza por niveles mediante botones estructurados.
 */
export default function ProgressiveHintStepper({
  activeLevel = 0,
  loadingLevel = 0,
  hintsByLevel = {},
  onRequestLevel,
  onHide,
  compact = false,
}) {
  const currentHint = activeLevel ? hintsByLevel[activeLevel] || null : null;
  const isLoading = loadingLevel > 0;
  const nextLevel = activeLevel < 3 ? activeLevel + 1 : 0;

  return (
    <div className={`ai-hint-stepper${compact ? ' is-compact' : ''}`}>
      <div className="ai-hint-trigger-row">
        <button
          type="button"
          className="ai-hint-main-btn"
          disabled={isLoading}
          aria-expanded={activeLevel > 0}
          onClick={() => {
            if (nextLevel === 0) onHide?.();
            else onRequestLevel?.(nextLevel);
          }}
        >
          <Lightbulb size={16} weight="duotone" />
          <span>
            {isLoading
              ? `Analizando intento (Nivel ${loadingLevel}/3)...`
              : activeLevel === 0
                ? 'Pista inteligente (0/3)'
                : activeLevel < 3
                  ? `Subir a Nivel ${activeLevel + 1}/3`
                  : 'Ocultar pistas'}
          </span>
        </button>

        {activeLevel > 0 && (
          <button
            type="button"
            className="ai-icon-ghost-btn"
            onClick={onHide}
            aria-label="Cerrar panel de pistas"
          >
            <X size={15} weight="bold" />
          </button>
        )}
      </div>

      {activeLevel > 0 && (
        <div
          className="ai-hint-card"
          role="status"
          aria-live="polite"
          aria-busy={isLoading}
        >
          <div className="ai-hint-level-tabs" role="tablist" aria-label="Niveles de pista progresiva">
            {HINT_LEVELS.map(({ level, shortLabel, icon: Icon }) => {
              const unlocked = Boolean(hintsByLevel[level]) || level <= activeLevel + 1;
              const isSelected = activeLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={!unlocked || isLoading}
                  className={`ai-hint-tab${isSelected ? ' is-active' : ''}${
                    hintsByLevel[level] ? ' is-unlocked' : ''
                  }`}
                  onClick={() => onRequestLevel?.(level)}
                >
                  <Icon size={13} weight={isSelected ? 'fill' : 'duotone'} />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>

          {isLoading ? (
            <div className="ai-skeleton-stack" aria-label="Cargando pista contextual">
              <span className="ai-skeleton-line w-60" />
              <span className="ai-skeleton-line w-100" />
              <span className="ai-skeleton-line w-85" />
            </div>
          ) : currentHint ? (
            <div className="ai-hint-content">
              <div className="ai-hint-header">
                <span className="ai-pill-tag">
                  <Sparkle size={12} weight="fill" />
                  {currentHint.levelLabel}
                </span>
                <strong>{currentHint.headline}</strong>
              </div>

              <p className="ai-hint-guidance">{currentHint.guidance}</p>

              {currentHint.level === 2 && currentHint.focusTarget && (
                <div className="ai-focus-target-box">
                  <div className="ai-focus-target-head">
                    <Crosshair size={15} weight="bold" />
                    <span>
                      Punto a revisar
                      {currentHint.focusTarget.lineNumber
                        ? ` · Línea / Paso ${currentHint.focusTarget.lineNumber}`
                        : ''}
                    </span>
                  </div>
                  <code className="ai-focus-token">{currentHint.focusTarget.blockOrToken}</code>
                  <p>{currentHint.focusTarget.issueSummary}</p>
                </div>
              )}

              {currentHint.level === 3 && currentHint.analogousExample && (
                <div className="ai-analogous-box">
                  <div className="ai-analogous-head">
                    <BookOpenText size={15} weight="duotone" />
                    <span>Ejemplo análogo resuelto (otro escenario)</span>
                  </div>
                  <p className="ai-analogous-scenario">{currentHint.analogousExample.scenario}</p>
                  <pre className="ai-code-block">
                    <code>{currentHint.analogousExample.solutionSnippet}</code>
                  </pre>
                  <p className="ai-analogous-why">{currentHint.analogousExample.whyItWorks}</p>
                </div>
              )}

              {currentHint.checkQuestion && (
                <p className="ai-check-question">
                  <b>Autocomprobación:</b> {currentHint.checkQuestion}
                </p>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
