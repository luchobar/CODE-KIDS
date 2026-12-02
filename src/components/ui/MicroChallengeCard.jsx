import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  CheckCircle,
  Lightning,
  Sparkle,
  Target,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

/**
 * Micro-reto interactivo adaptativo generado por Gemini/PIPO enfocado únicamente en la falencia detectada.
 * Soporta tres mecánicas nativas en la misma interfaz: order-steps, fix-bug y fill-value.
 */
export default function MicroChallengeCard({
  challenge,
  loading = false,
  open = false,
  onClose,
  onRegenerate,
  onSolved,
}) {
  const [selectedId, setSelectedId] = useState('');
  const [orderedItems, setOrderedItems] = useState([]);
  const [status, setStatus] = useState('idle'); // 'idle' | 'correct' | 'wrong'

  useEffect(() => {
    setSelectedId('');
    setStatus('idle');
    if (challenge?.items?.length) {
      setOrderedItems(challenge.items);
    } else {
      setOrderedItems([]);
    }
  }, [challenge]);

  if (!open) return null;

  const moveOrderItem = (index, delta) => {
    setStatus('idle');
    setOrderedItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleVerify = () => {
    if (!challenge) return;
    let passed = false;

    if (challenge.interactionType === 'order-steps') {
      const expected = challenge.correctOrderIds || [];
      passed =
        expected.length === orderedItems.length &&
        orderedItems.every((item, idx) => item.id === expected[idx]);
    } else {
      passed = Boolean(selectedId) && selectedId === challenge.correctItemId;
    }

    setStatus(passed ? 'correct' : 'wrong');
    if (passed) {
      onSolved?.(challenge);
    }
  };

  const contextLines = String(challenge?.codeContext || '')
    .split('\n')
    .filter((l) => l.length > 0);

  return (
    <section
      className="ai-micro-challenge-card"
      role="region"
      aria-label="Micro-reto de refuerzo adaptativo"
      aria-busy={loading}
    >
      <div className="ai-card-topbar">
        <div className="ai-card-title-wrap">
          <span className="ai-pill-tag is-lime">
            <Target size={13} weight="fill" />
            <span>Micro-Reto de Refuerzo</span>
          </span>
          {!loading && challenge?.conceptTag && (
            <span className="ai-pill-subtle">{challenge.conceptTag}</span>
          )}
          {!loading && challenge?.estimatedSeconds && (
            <span className="ai-pill-subtle">~{challenge.estimatedSeconds}s</span>
          )}
        </div>
        <div className="ai-card-topbar-actions">
          {!loading && onRegenerate && (
            <button
              type="button"
              className="ai-mini-action-btn"
              onClick={onRegenerate}
              title="Generar otro micro-reto similar"
            >
              <ArrowCounterClockwise size={13} weight="bold" />
              <span>Otro ejemplo</span>
            </button>
          )}
          <button
            type="button"
            className="ai-icon-ghost-btn"
            onClick={onClose}
            aria-label="Cerrar micro-reto"
          >
            <X size={15} weight="bold" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="ai-skeleton-stack" aria-label="Generando micro-reto adaptativo">
          <p className="ai-loading-caption">
            <Sparkle size={14} weight="fill" /> PIPO está creando un micro-reto más sencillo enfocado en tu falencia...
          </p>
          <span className="ai-skeleton-line w-70" />
          <span className="ai-skeleton-line w-100" />
          <span className="ai-skeleton-block" />
        </div>
      ) : challenge ? (
        <div className="ai-micro-body">
          <h4 className="ai-micro-title">{challenge.title}</h4>
          <p className="ai-micro-objective">{challenge.objective}</p>

          {contextLines.length > 0 && (
            <div className="ai-code-context-box" aria-label="Contexto del micro-reto">
              {contextLines.map((line, idx) => {
                const isBugLine =
                  challenge.interactionType === 'fix-bug' &&
                  idx === Number(challenge.bugLineIndex);
                return (
                  <div
                    key={`${idx}-${line}`}
                    className={`ai-code-line${isBugLine ? ' is-bug-highlight' : ''}`}
                  >
                    <span className="ai-code-line-num">{idx + 1}</span>
                    <code>{line}</code>
                    {isBugLine && <span className="ai-bug-badge">Revisar aquí</span>}
                  </div>
                );
              })}
            </div>
          )}

          <p className="ai-micro-question">{challenge.promptQuestion}</p>

          {challenge.interactionType === 'order-steps' ? (
            <div className="ai-order-list">
              {orderedItems.map((item, idx) => (
                <div className="ai-order-row" key={item.id}>
                  <span className="ai-order-index">{idx + 1}</span>
                  <div className="ai-order-copy">
                    <b>{item.label}</b>
                    {item.codeSnippet && <code>{item.codeSnippet}</code>}
                  </div>
                  <div className="ai-order-controls">
                    <button
                      type="button"
                      className="ai-icon-ghost-btn"
                      disabled={idx === 0 || status === 'correct'}
                      aria-label={`Subir paso ${item.label}`}
                      onClick={() => moveOrderItem(idx, -1)}
                    >
                      <ArrowUp size={14} weight="bold" />
                    </button>
                    <button
                      type="button"
                      className="ai-icon-ghost-btn"
                      disabled={idx === orderedItems.length - 1 || status === 'correct'}
                      aria-label={`Bajar paso ${item.label}`}
                      onClick={() => moveOrderItem(idx, 1)}
                    >
                      <ArrowDown size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="ai-choice-grid" role="radiogroup" aria-label={challenge.promptQuestion}>
              {(challenge.items || []).map((item) => {
                const isSelected = selectedId === item.id;
                const isCorrectHighlight =
                  status === 'correct' && item.id === challenge.correctItemId;
                const isWrongHighlight = status === 'wrong' && isSelected;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={status === 'correct'}
                    className={`ai-choice-card${isSelected ? ' is-selected' : ''}${
                      isCorrectHighlight ? ' is-correct' : ''
                    }${isWrongHighlight ? ' is-wrong' : ''}`}
                    onClick={() => {
                      setSelectedId(item.id);
                      setStatus('idle');
                    }}
                  >
                    <b>{item.label}</b>
                    {item.codeSnippet && <code>{item.codeSnippet}</code>}
                  </button>
                );
              })}
            </div>
          )}

          <div className="ai-micro-actions">
            {status !== 'correct' ? (
              <button
                type="button"
                className="button-primary"
                disabled={challenge.interactionType !== 'order-steps' && !selectedId}
                onClick={handleVerify}
              >
                <Lightning size={15} weight="fill" />
                <span>Comprobar micro-reto</span>
              </button>
            ) : (
              <button type="button" className="button-primary" onClick={onClose}>
                <CheckCircle size={15} weight="fill" />
                <span>¡Entendido! Volver al ejercicio principal</span>
              </button>
            )}
          </div>

          {status === 'correct' && (
            <div className="ai-micro-feedback is-success" role="status">
              <CheckCircle size={18} weight="fill" />
              <div>
                <b>¡Concepto reforzado!</b>
                <p>{challenge.successExplanation}</p>
              </div>
            </div>
          )}

          {status === 'wrong' && (
            <div className="ai-micro-feedback is-retry" role="status">
              <WarningCircle size={18} weight="fill" />
              <div>
                <b>Casi lo logras, inténtalo de nuevo:</b>
                <p>{challenge.retryHint}</p>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
