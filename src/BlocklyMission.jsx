import {
  ArrowCounterClockwise,
  CheckCircle,
  FastForward,
  GitDiff,
  Pause,
  Play,
  Target,
  WarningCircle,
} from '@phosphor-icons/react';
import { BLOCKLY_LESSONS, challengeCategory, getBlocklyChallenge } from './blocklyChallenges.js';
import BlocklyBriefingPanel from './components/ui/BlocklyBriefingPanel.jsx';
import CauseEffectComparator from './components/ui/CauseEffectComparator.jsx';
import ContextualTooltip from './components/ui/ContextualTooltip.jsx';
import MicroChallengeCard from './components/ui/MicroChallengeCard.jsx';
import RobotGridStage from './components/ui/RobotGridStage.jsx';
import { WORKSPACE_TOOLTIPS } from './data/pedagogicalGlossary.js';
import { BLOCKLY_MAX_BLOCKS } from './engines/blocklyConfig.js';
import { useBlocklyWorkspace } from './hooks/useBlocklyWorkspace.js';
import { useStudentAiTools } from './hooks/useStudentAiTools.js';
import './BlocklyMission.css';

function buildMissionGoals(mission) {
  const requirementNote =
    mission.requiresBlock === 'ck_repeat'
      ? 'Usa el bloque morado «repetir» para ahorrar energía.'
      : mission.requiresBlock === 'ck_if_wall'
        ? 'Usa el sensor naranja «si hay pared» para decidir.'
        : 'Ordena los bloques de arriba hacia abajo sin pasos extra.';

  return [
    `Lleva a Pipo hasta la estrella en (${mission.goal.x + 1}, ${mission.goal.y + 1}).`,
    mission.wall
      ? 'Esquiva el obstáculo energético del tablero.'
      : 'Mantén a Pipo dentro de los límites del mapa.',
    requirementNote,
  ];
}

/**
 * Vista interactiva de programación por bloques con Blockly, simulación paso a paso
 * y utilidades nativas de IA (Pistas progresivas 3 niveles, Micro-Reto y Causa/Efecto).
 */
export default function BlocklyMission({
  templateId = 'sequence-order',
  missionId,
  onComplete,
  dialogue = '¡Hola, explorador! Conecta los bloques como piezas de energía para llevarme a la estrella.',
  mood = 'hello',
  soundEnabled = false,
  showInlineRemediation = true,
}) {
  const mission = getBlocklyChallenge(missionId, templateId);
  const category = mission ? challengeCategory(mission) : 'Secuencias';
  const lesson = BLOCKLY_LESSONS[category] || BLOCKLY_LESSONS.Secuencias;

  const {
    hostRef,
    position,
    trail,
    running,
    paused,
    activeBlockLabel,
    blockCount,
    snapPulse,
    showConfetti,
    message,
    messageIsError,
    workspaceError,
    attempts,
    hintIndex,
    mobileTab,
    switchMobileTab,
    runProgram,
    togglePause,
    runSingleStep,
    resetRun,
    showNextHint,
    getLiveBlockEvidence,
  } = useBlocklyWorkspace({
    mission,
    lessonHintsLength: lesson.hints.length,
    onComplete,
    soundEnabled,
  });

  const aiTools = useStudentAiTools(mission?.id || templateId);

  if (!mission) {
    return (
      <div className="empty-state-card">
        <p>No encontramos esta misión de bloques en el catálogo.</p>
      </div>
    );
  }

  const missionGoals = buildMissionGoals(mission);
  const isWonMessage = message.startsWith('Objetivo completado');
  const hasFailedAttempt = Boolean(message) && !isWonMessage;

  const buildAiContext = () => ({
    missionId: mission.id,
    skill: mission.skill,
    language: 'Bloques Blockly',
    challengeTitle: mission.exerciseTitle || mission.name,
    instructions: `${mission.instructions} Inicio: (${mission.start.x + 1},${mission.start.y + 1}), Meta: (${mission.goal.x + 1},${mission.goal.y + 1})${
      mission.wall ? `, Muro: (${mission.wall.x + 1},${mission.wall.y + 1})` : ''
    }`,
    codeOrBlocks: getLiveBlockEvidence(),
    errorHint: hasFailedAttempt ? message : '',
    attempts,
  });

  return (
    <div className="blockly-mission">
      <div className="blockly-mobile-tabs-bar" role="tablist" aria-label="Selector de vista móvil">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'editor'}
          className={`blockly-mobile-tab-btn${mobileTab === 'editor' ? ' active' : ''}`}
          onClick={() => switchMobileTab('editor')}
        >
          <span className="tab-icon">🧩</span>
          <span>Bloques</span>
          <span className="mobile-pill-badge">{blockCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'stage'}
          className={`blockly-mobile-tab-btn${mobileTab === 'stage' ? ' active' : ''}`}
          onClick={() => switchMobileTab('stage')}
        >
          <span className="tab-icon">🤖</span>
          <span>Escenario</span>
          {running && <span className="tab-live-pulse" />}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'briefing'}
          className={`blockly-mobile-tab-btn${mobileTab === 'briefing' ? ' active' : ''}`}
          onClick={() => switchMobileTab('briefing')}
        >
          <span className="tab-icon">💡</span>
          <span>Pipo y Pistas</span>
          {aiTools.activeHintLevel > 0 && (
            <span className="tab-hint-counter">{aiTools.activeHintLevel}</span>
          )}
        </button>
      </div>

      <div className={`blockly-three-panel-grid mobile-active-${mobileTab}`}>
        <BlocklyBriefingPanel
          mood={mood}
          dialogue={dialogue}
          skill={mission.skill}
          missionGoals={missionGoals}
          category={category}
          lesson={lesson}
          hintIndex={hintIndex}
          onToggleHint={showNextHint}
          progressiveHints={{
            activeLevel: aiTools.activeHintLevel,
            loadingLevel: aiTools.hintLoadingLevel,
            hintsByLevel: aiTools.hintsByLevel,
            onRequestLevel: (level) => aiTools.requestHintLevel(level, buildAiContext()),
            onHide: aiTools.hideHints,
          }}
        />

        <section className="blockly-editor-panel tab-panel-editor" aria-label="Espacio de trabajo de bloques">
          <div className="editor-panel-toolbar">
            <div className="editor-toolbar-title">
              <span className="editor-dot cyan" />
              <span className="editor-dot violet" />
              <span className="editor-dot lime" />
              <b>Constructor de Bloques</b>
            </div>
            <div className="editor-toolbar-badges">
              {snapPulse && (
                <span className="snap-feedback-pill" role="status">
                  ⚡ ¡Bloque ensamblado!
                </span>
              )}
              <span className="block-counter-pill">
                Bloques: <b>{blockCount}</b> / {BLOCKLY_MAX_BLOCKS}
              </span>
              <ContextualTooltip
                label="Límite de bloques"
                content={WORKSPACE_TOOLTIPS.blockLimit}
                align="right"
              />
            </div>
          </div>

          <div className="blockly-editor-area">
            {workspaceError ? (
              <div className="auth-alert-box error" role="alert">
                <WarningCircle size={18} weight="fill" />
                <span>{workspaceError}</span>
              </div>
            ) : (
              <div ref={hostRef} className="blockly-host" aria-label="Editor de programación por bloques" />
            )}
          </div>

          <div className="blockly-editor-mobile-quickbar">
            <button type="button" className="btn-quick-run" onClick={runProgram} disabled={running}>
              <Play size={16} weight="fill" />
              <span>{running ? 'Ejecutando en Escenario...' : 'Probar en Escenario ▶️'}</span>
            </button>
            <button type="button" className="btn-quick-switch" onClick={() => switchMobileTab('stage')}>
              <span>Ver Escenario 🤖</span>
            </button>
          </div>
        </section>

        <section className="robot-game tab-panel-stage" aria-label="Escenario de simulación">
          {showConfetti && (
            <div className="confetti-burst" aria-hidden="true">
              {Array.from({ length: 18 }, (_, idx) => (
                <span key={`confetti-${idx}`} className={`confetti-piece c-${idx % 6}`} />
              ))}
            </div>
          )}

          <div className="robot-game-header">
            <div className="robot-game-title">
              <span className="stage-badge">{mission.level}</span>
              <b>{mission.name}</b>
            </div>
            <span className="stage-coords-pill">
              Pos: ({position.x + 1}, {position.y + 1})
            </span>
          </div>

          <RobotGridStage
            position={position}
            goal={mission.goal}
            wall={mission.wall}
            trail={trail}
            variant="blockly"
          />

          {activeBlockLabel && (
            <div className="active-step-monitor" role="status">
              <FastForward size={14} weight="fill" />
              <span>{activeBlockLabel}</span>
            </div>
          )}

          <div className="robot-controls">
            <button type="button" className="game-check" onClick={runProgram} disabled={running}>
              <Play size={16} weight="fill" />
              <span>{running ? 'Ejecutando' : 'Probar'}</span>
            </button>

            <div className="media-secondary-controls">
              <button
                type="button"
                className="media-ctrl-btn step-btn"
                onClick={runSingleStep}
                disabled={running}
                title="Ejecutar un bloque a la vez"
              >
                <FastForward size={15} weight="bold" />
                <span>Paso a paso</span>
              </button>

              {running && (
                <button
                  type="button"
                  className="media-ctrl-btn pause-btn"
                  onClick={togglePause}
                  title={paused ? 'Reanudar ejecución' : 'Pausar ejecución'}
                >
                  {paused ? <Play size={15} weight="fill" /> : <Pause size={15} weight="fill" />}
                  <span>{paused ? 'Reanudar' : 'Pausa'}</span>
                </button>
              )}

              <button
                type="button"
                className="robot-reset"
                onClick={resetRun}
                disabled={running && !paused}
                title="Reiniciar escenario"
              >
                <ArrowCounterClockwise size={15} weight="bold" />
                <span>Reiniciar</span>
              </button>

              <button
                type="button"
                className="media-ctrl-btn switch-blocks-btn"
                onClick={() => switchMobileTab('editor')}
                title="Volver al constructor de bloques"
              >
                <span>🧩 Bloques</span>
              </button>
            </div>

            <div className="blockly-stage-helper-row">
              <small className="blockly-attempts">Intentos en esta misión: {attempts}</small>
              <ContextualTooltip
                label="Depuración paso a paso"
                content={WORKSPACE_TOOLTIPS.stepDebugger}
                align="right"
              />
            </div>
          </div>
        </section>
      </div>

      {message && (
        <div className="blockly-feedback-stack">
          <p
            className={`blockly-feedback${isWonMessage ? ' won' : messageIsError ? ' error' : ''}`}
            role="status"
          >
            {isWonMessage ? <CheckCircle size={20} weight="fill" /> : <WarningCircle size={20} weight="fill" />}
            <span>{message}</span>
          </p>

          {showInlineRemediation && hasFailedAttempt && (
            <div className="pipo-remediation-actions">
              <button
                type="button"
                className="ai-action-pill is-lime"
                disabled={aiTools.microChallengeLoading}
                onClick={() => aiTools.requestMicroChallenge(buildAiContext())}
              >
                <Target size={15} weight="fill" />
                <span>
                  {aiTools.microChallengeLoading
                    ? 'Preparando micro-reto...'
                    : 'Practicar esta falencia'}
                </span>
              </button>
              <button
                type="button"
                className={`ai-action-pill is-amber${aiTools.causeEffectOpen ? ' is-active' : ''}`}
                disabled={aiTools.causeEffectLoading}
                onClick={() => aiTools.toggleCauseEffect(buildAiContext())}
              >
                <GitDiff size={15} weight="bold" />
                <span>
                  {aiTools.causeEffectLoading
                    ? 'Comparando pasos...'
                    : aiTools.causeEffectOpen
                      ? 'Ocultar comparador'
                      : 'Lo que pasó vs. Lo que debía pasar'}
                </span>
              </button>
            </div>
          )}

          {showInlineRemediation && (
            <>
              <CauseEffectComparator
                comparison={aiTools.causeEffect}
                loading={aiTools.causeEffectLoading}
                open={aiTools.causeEffectOpen}
                onClose={() => aiTools.toggleCauseEffect(buildAiContext())}
              />
              <MicroChallengeCard
                challenge={aiTools.microChallenge}
                loading={aiTools.microChallengeLoading}
                open={aiTools.microChallengeOpen}
                onClose={aiTools.closeMicroChallenge}
                onRegenerate={() =>
                  aiTools.requestMicroChallenge(buildAiContext(), { forceRefresh: true })
                }
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
