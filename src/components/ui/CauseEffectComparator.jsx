import { useState } from 'react';
import {
  CheckCircle,
  GitDiff,
  Sparkle,
  Warning,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

const STATUS_META = {
  match: { label: 'Coincide', icon: CheckCircle, className: 'is-match' },
  divergence: { label: 'Punto de desvío', icon: WarningCircle, className: 'is-divergence' },
  consequence: { label: 'Efecto posterior', icon: Warning, className: 'is-consequence' },
};

/**
 * Tarjeta interactiva «Lo que pasó vs. Lo que debía pasar» generada desde JSON Schema de Gemini.
 * Resalta paso a paso el punto exacto donde divergió la lógica del estudiante.
 */
export default function CauseEffectComparator({
  comparison,
  loading = false,
  open = false,
  onClose,
}) {
  const [focusedStep, setFocusedStep] = useState(null);

  if (!open) return null;

  const activeStepNum = focusedStep || comparison?.divergenceStepNumber || 1;

  return (
    <section
      className="ai-cause-effect-card"
      role="region"
      aria-label="Comparador visual de causa y efecto"
      aria-busy={loading}
    >
      <div className="ai-card-topbar">
        <div className="ai-card-title-wrap">
          <span className="ai-pill-tag is-amber">
            <GitDiff size={13} weight="bold" />
            <span>Lo que pasó vs. Lo que debía pasar</span>
          </span>
          {!loading && comparison?.rootCauseLabel && (
            <span className="ai-pill-subtle">{comparison.rootCauseLabel}</span>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            className="ai-icon-ghost-btn"
            onClick={onClose}
            aria-label="Cerrar comparador de causa y efecto"
          >
            <X size={15} weight="bold" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="ai-skeleton-stack" aria-label="Analizando causa y efecto paso a paso">
          <p className="ai-loading-caption">
            <Sparkle size={14} weight="fill" /> PIPO está comparando tu ejecución paso a paso contra el resultado esperado...
          </p>
          <span className="ai-skeleton-line w-85" />
          <span className="ai-skeleton-block" />
        </div>
      ) : comparison ? (
        <div className="ai-ce-body">
          <p className="ai-ce-summary">{comparison.summary}</p>

          <div className="ai-ce-step-pills" role="tablist" aria-label="Pasos de ejecución">
            {(comparison.steps || []).map((step) => {
              const meta = STATUS_META[step.status] || STATUS_META.match;
              const isSelected = activeStepNum === step.stepNumber;
              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`ai-ce-step-pill ${meta.className}${isSelected ? ' is-selected' : ''}`}
                  onClick={() => setFocusedStep(step.stepNumber)}
                >
                  <span>Paso {step.stepNumber}</span>
                  {step.status === 'divergence' && <b>· Desvío</b>}
                </button>
              );
            })}
          </div>

          <div className="ai-ce-timeline">
            {(comparison.steps || []).map((step) => {
              const meta = STATUS_META[step.status] || STATUS_META.match;
              const Icon = meta.icon;
              const isFocused = activeStepNum === step.stepNumber;
              return (
                <article
                  key={step.stepNumber}
                  className={`ai-ce-row ${meta.className}${isFocused ? ' is-focused' : ''}`}
                  onClick={() => setFocusedStep(step.stepNumber)}
                >
                  <div className="ai-ce-row-head">
                    <span className={`ai-ce-status-badge ${meta.className}`}>
                      <Icon size={13} weight="fill" />
                      <span>
                        Paso {step.stepNumber} · {meta.label}
                      </span>
                    </span>
                    <code className="ai-ce-code-token">{step.codeOrBlock}</code>
                  </div>

                  <div className="ai-ce-compare-grid">
                    <div className="ai-ce-col is-actual">
                      <small>Lo que pasó</small>
                      <p>{step.whatHappened}</p>
                    </div>
                    <div className="ai-ce-col is-expected">
                      <small>Lo que debía pasar</small>
                      <p>{step.whatShouldHappen}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {comparison.fixDirection && (
            <div className="ai-ce-fix-banner">
              <b>Qué ajustar ahora:</b>
              <span>{comparison.fixDirection}</span>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
