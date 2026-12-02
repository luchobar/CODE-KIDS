import { z } from 'zod';

// =============================================================================
// 1. MICRO-RETO DE REFUERZO ADAPTATIVO
// =============================================================================

export const MICRO_CHALLENGE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    conceptTag: { type: 'string' },
    title: { type: 'string' },
    objective: { type: 'string' },
    interactionType: { type: 'string', enum: ['order-steps', 'fix-bug', 'fill-value'] },
    codeContext: { type: 'string' },
    bugLineIndex: { type: 'integer', minimum: 0 },
    promptQuestion: { type: 'string' },
    items: {
      type: 'array',
      minItems: 2,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          codeSnippet: { type: 'string' },
        },
        required: ['id', 'label'],
      },
    },
    correctOrderIds: { type: 'array', items: { type: 'string' } },
    correctItemId: { type: 'string' },
    successExplanation: { type: 'string' },
    retryHint: { type: 'string' },
    estimatedSeconds: { type: 'integer', minimum: 15, maximum: 180 },
  },
  required: [
    'conceptTag',
    'title',
    'objective',
    'interactionType',
    'promptQuestion',
    'items',
    'successExplanation',
    'retryHint',
  ],
};

export const MicroChallengeItemSchema = z.object({
  id: z.string().trim().min(1).max(32),
  label: z.string().trim().min(1).max(160),
  codeSnippet: z.string().trim().max(200).optional().default(''),
});

export const MicroChallengeOutputSchema = z
  .object({
    conceptTag: z.string().trim().min(1).max(60),
    title: z.string().trim().min(1).max(110),
    objective: z.string().trim().min(1).max(240),
    interactionType: z.enum(['order-steps', 'fix-bug', 'fill-value']),
    codeContext: z.string().max(600).optional().default(''),
    bugLineIndex: z.coerce.number().int().min(0).max(40).optional().default(0),
    promptQuestion: z.string().trim().min(1).max(240),
    items: z.array(MicroChallengeItemSchema).min(2).max(4),
    correctOrderIds: z.array(z.string().trim().min(1)).optional().default([]),
    correctItemId: z.string().trim().optional().default(''),
    successExplanation: z.string().trim().min(1).max(280),
    retryHint: z.string().trim().min(1).max(220),
    estimatedSeconds: z.coerce.number().int().min(15).max(180).optional().default(45),
  })
  .transform((data) => {
    const validIds = data.items.map((item) => item.id);
    const idSet = new Set(validIds);

    if (data.interactionType === 'order-steps') {
      const cleanedOrder = data.correctOrderIds.filter((id) => idSet.has(id));
      const uniqueOrder = Array.from(new Set(cleanedOrder));
      const finalOrder =
        uniqueOrder.length === validIds.length ? uniqueOrder : validIds;
      return {
        ...data,
        correctOrderIds: finalOrder,
        correctItemId: '',
      };
    }

    const resolvedCorrectId = idSet.has(data.correctItemId)
      ? data.correctItemId
      : validIds[0];
    return {
      ...data,
      correctOrderIds: [],
      correctItemId: resolvedCorrectId,
    };
  });

// =============================================================================
// 2. SISTEMA DE PISTAS PROGRESIVAS (SCAFFOLDING DE 3 NIVELES)
// =============================================================================

export const PROGRESSIVE_HINT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    level: { type: 'integer', enum: [1, 2, 3] },
    levelLabel: { type: 'string' },
    headline: { type: 'string' },
    guidance: { type: 'string' },
    focusTarget: {
      type: 'object',
      properties: {
        lineNumber: { type: 'integer', minimum: 1 },
        blockOrToken: { type: 'string' },
        issueSummary: { type: 'string' },
      },
      required: ['blockOrToken', 'issueSummary'],
    },
    analogousExample: {
      type: 'object',
      properties: {
        scenario: { type: 'string' },
        solutionSnippet: { type: 'string' },
        whyItWorks: { type: 'string' },
      },
      required: ['scenario', 'solutionSnippet', 'whyItWorks'],
    },
    checkQuestion: { type: 'string' },
  },
  required: ['level', 'levelLabel', 'headline', 'guidance', 'checkQuestion'],
};

const FocusTargetSchema = z.object({
  lineNumber: z.coerce.number().int().min(1).max(200).optional(),
  blockOrToken: z.string().trim().min(1).max(100),
  issueSummary: z.string().trim().min(1).max(220),
});

const AnalogousExampleSchema = z.object({
  scenario: z.string().trim().min(1).max(220),
  solutionSnippet: z.string().trim().min(1).max(480),
  whyItWorks: z.string().trim().min(1).max(260),
});

export const ProgressiveHintOutputSchema = z.object({
  level: z.coerce.number().int().min(1).max(3),
  levelLabel: z.string().trim().min(1).max(70),
  headline: z.string().trim().min(1).max(120),
  guidance: z.string().trim().min(1).max(340),
  focusTarget: FocusTargetSchema.nullable().optional().default(null),
  analogousExample: AnalogousExampleSchema.nullable().optional().default(null),
  checkQuestion: z.string().trim().min(1).max(200),
});

// =============================================================================
// 3. COMPARADOR VISUAL DE CAUSA Y EFECTO
// =============================================================================

export const CAUSE_EFFECT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    divergenceStepNumber: { type: 'integer', minimum: 1 },
    rootCauseLabel: { type: 'string' },
    steps: {
      type: 'array',
      minItems: 2,
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          stepNumber: { type: 'integer', minimum: 1 },
          codeOrBlock: { type: 'string' },
          whatHappened: { type: 'string' },
          whatShouldHappen: { type: 'string' },
          status: { type: 'string', enum: ['match', 'divergence', 'consequence'] },
        },
        required: ['stepNumber', 'codeOrBlock', 'whatHappened', 'whatShouldHappen', 'status'],
      },
    },
    fixDirection: { type: 'string' },
  },
  required: ['summary', 'divergenceStepNumber', 'rootCauseLabel', 'steps', 'fixDirection'],
};

const CauseEffectStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1).max(20),
  codeOrBlock: z.string().trim().min(1).max(140),
  whatHappened: z.string().trim().min(1).max(220),
  whatShouldHappen: z.string().trim().min(1).max(220),
  status: z.enum(['match', 'divergence', 'consequence']),
});

export const CauseEffectOutputSchema = z
  .object({
    summary: z.string().trim().min(1).max(280),
    divergenceStepNumber: z.coerce.number().int().min(1).max(20),
    rootCauseLabel: z.string().trim().min(1).max(80),
    steps: z.array(CauseEffectStepSchema).min(2).max(6),
    fixDirection: z.string().trim().min(1).max(240),
  })
  .transform((data) => {
    const normalizedSteps = data.steps.map((step, idx) => ({
      ...step,
      stepNumber: idx + 1,
    }));
    const explicitDivergence = normalizedSteps.find((s) => s.status === 'divergence');
    const resolvedDivergenceStep = explicitDivergence
      ? explicitDivergence.stepNumber
      : Math.min(data.divergenceStepNumber, normalizedSteps.length);

    if (!explicitDivergence && normalizedSteps[resolvedDivergenceStep - 1]) {
      normalizedSteps[resolvedDivergenceStep - 1].status = 'divergence';
    }

    return {
      ...data,
      divergenceStepNumber: resolvedDivergenceStep,
      steps: normalizedSteps,
    };
  });
