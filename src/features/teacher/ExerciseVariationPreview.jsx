import { useState } from 'react';
import {
  ArrowCounterClockwise,
  CheckCircle,
  MagicWand,
  NotePencil,
  Plus,
  Sparkle,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

/**
 * Vista previa interactiva de una variación de ejercicio generada por Gemini/PIPO
 * en el formato exacto de CodeKids, lista para publicar al instante o cargar en el editor.
 */
export default function ExerciseVariationPreview({
  group,
  variation,
  loading = false,
  onPublishNow,
  onLoadIntoEditor,
  onRegenerate,
  onClose,
}) {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishError, setPublishError] = useState('');

  if (!loading && !variation) return null;

  const handlePublish = async () => {
    if (!onPublishNow || !variation || publishing) return;
    setPublishing(true);
    setPublishError('');
    try {
      await onPublishNow({
        title: variation.title,
        instructions: variation.instructions,
        skill: variation.skill,
        templateId: variation.templateId,
        missionId: variation.missionId,
        group,
      });
      setPublished(true);
    } catch (err) {
      setPublishError(err?.message || 'No se pudo publicar la variación en el curso.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <section
      className="ai-variation-card"
      role="region"
      aria-label="Variación de ejercicio generada por PIPO"
      aria-busy={loading}
    >
      <div className="ai-card-topbar">
        <div className="ai-card-title-wrap">
          <span className="ai-pill-tag is-violet">
            <MagicWand size={14} weight="fill" />
            <span>Variación generada por PIPO</span>
          </span>
          {!loading && variation?.narrativeTheme && (
            <span className="ai-pill-subtle">{variation.narrativeTheme}</span>
          )}
          {!loading && variation?.difficultyLevel && (
            <span className="ai-pill-subtle">{variation.difficultyLevel}</span>
          )}
        </div>
        <div className="ai-card-topbar-actions">
          {!loading && onRegenerate && (
            <button
              type="button"
              className="ai-mini-action-btn"
              onClick={() => {
                setPublished(false);
                setPublishError('');
                onRegenerate();
              }}
            >
              <ArrowCounterClockwise size={13} weight="bold" />
              <span>Otra variación</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="ai-icon-ghost-btn"
              onClick={onClose}
              aria-label="Cerrar variación"
            >
              <X size={15} weight="bold" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="ai-skeleton-stack" aria-label="Creando variación equivalente">
          <p className="ai-loading-caption">
            <Sparkle size={14} weight="fill" /> PIPO está creando una variación con el mismo objetivo pedagógico y un contexto renovado...
          </p>
          <span className="ai-skeleton-line w-60" />
          <span className="ai-skeleton-line w-100" />
          <span className="ai-skeleton-line w-85" />
        </div>
      ) : variation ? (
        <div className="ai-variation-body">
          <div className="ai-variation-meta-row">
            <span>
              Habilidad: <b>{variation.skill}</b>
            </span>
            <span>
              Motor: <code>{variation.templateId}</code>
            </span>
            <span>
              Misión base: <code>{variation.missionId}</code>
            </span>
          </div>

          <h4 className="ai-variation-title">{variation.title}</h4>
          <p className="ai-variation-instructions">{variation.instructions}</p>

          <p className="ai-variation-objective">
            <b>Objetivo pedagógico conservado:</b> {variation.pedagogicalObjective}
          </p>

          {variation.variationHighlights?.length > 0 && (
            <ul className="ai-variation-highlights">
              {variation.variationHighlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}

          {publishError && (
            <p className="auth-alert-box error" role="alert">
              <WarningCircle size={15} weight="fill" />
              <span>{publishError}</span>
            </p>
          )}

          <div className="ai-variation-actions">
            {published ? (
              <span className="proposal-assigned-pill" role="status">
                <CheckCircle size={16} weight="fill" />
                <span>Variación publicada en {group}</span>
              </span>
            ) : (
              onPublishNow && (
                <button
                  type="button"
                  className="button-primary"
                  disabled={publishing}
                  onClick={handlePublish}
                >
                  <Plus size={15} weight="bold" />
                  <span>{publishing ? 'Publicando...' : `Guardar y asignar a ${group}`}</span>
                </button>
              )
            )}

            {onLoadIntoEditor && (
              <button
                type="button"
                className="button-secondary-pill"
                onClick={() => onLoadIntoEditor(variation)}
              >
                <NotePencil size={15} weight="regular" />
                <span>Editar antes de publicar</span>
              </button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
