import { z } from 'zod';

// =============================================================================
// 1. RADAR DE FALENCIAS GRUPALES (DIAGNÓSTICO DE CLASE)
// =============================================================================

export const GROUP_RADAR_JSON_SCHEMA = {
  type: 'object',
  properties: {
    groupSummary: { type: 'string' },
    topWeakConcepts: {
      type: 'array',
      minItems: 1,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          concept: { type: 'string' },
          affectedStudentsCount: { type: 'integer', minimum: 0 },
          affectedPercentage: { type: 'integer', minimum: 0, maximum: 100 },
          dominantErrorPattern: { type: 'string' },
          severity: { type: 'string', enum: ['alta', 'media', 'baja'] },
        },
        required: [
          'concept',
          'affectedStudentsCount',
          'affectedPercentage',
          'dominantErrorPattern',
          'severity',
        ],
      },
    },
    tenMinuteReviewActivity: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        targetConcepts: { type: 'array', items: { type: 'string' } },
        materials: { type: 'string' },
        timeline: {
          type: 'array',
          minItems: 2,
          maxItems: 4,
          items: {
            type: 'object',
            properties: {
              minutes: { type: 'string' },
              phase: { type: 'string' },
              teacherAction: { type: 'string' },
            },
            required: ['minutes', 'phase', 'teacherAction'],
          },
        },
        quickCheckQuestion: { type: 'string' },
      },
      required: ['title', 'targetConcepts', 'timeline', 'quickCheckQuestion'],
    },
  },
  required: ['groupSummary', 'topWeakConcepts', 'tenMinuteReviewActivity'],
};

const WeakConceptSchema = z.object({
  concept: z.string().trim().min(1).max(70),
  affectedStudentsCount: z.coerce.number().int().min(0).max(500),
  affectedPercentage: z.coerce.number().int().min(0).max(100),
  dominantErrorPattern: z.string().trim().min(1).max(220),
  severity: z.enum(['alta', 'media', 'baja']),
});

const ReviewPhaseSchema = z.object({
  minutes: z.string().trim().min(1).max(32),
  phase: z.string().trim().min(1).max(80),
  teacherAction: z.string().trim().min(1).max(260),
});

export const GroupRadarOutputSchema = z.object({
  groupSummary: z.string().trim().min(1).max(340),
  topWeakConcepts: z.array(WeakConceptSchema).min(1).max(3),
  tenMinuteReviewActivity: z.object({
    title: z.string().trim().min(1).max(120),
    targetConcepts: z.array(z.string().trim().min(1).max(60)).min(1).max(3),
    materials: z.string().trim().max(200).optional().default('Tablero o proyector del aula'),
    timeline: z.array(ReviewPhaseSchema).min(2).max(4),
    quickCheckQuestion: z.string().trim().min(1).max(240),
  }),
});

// =============================================================================
// 2. ALERTAS TEMPRANAS DE BLOQUEO
// =============================================================================

export const BLOCKAGE_ALERTS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    alerts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          studentId: { type: 'string' },
          studentName: { type: 'string' },
          skill: { type: 'string' },
          exerciseTitle: { type: 'string' },
          failedAttemptsCount: { type: 'integer', minimum: 1 },
          severity: { type: 'string', enum: ['critica', 'preventiva'] },
          blockageOneLiner: { type: 'string' },
          repeatedErrorPattern: { type: 'string' },
          quickIntervention: { type: 'string' },
          suggestedMissionId: { type: 'string' },
        },
        required: [
          'studentName',
          'skill',
          'failedAttemptsCount',
          'severity',
          'blockageOneLiner',
          'quickIntervention',
        ],
      },
    },
  },
  required: ['alerts'],
};

const BlockageAlertItemSchema = z.object({
  studentId: z.string().trim().max(64).optional().default(''),
  studentName: z.string().trim().min(1).max(80),
  skill: z.string().trim().min(1).max(60),
  exerciseTitle: z.string().trim().max(120).optional().default('Actividad del curso'),
  failedAttemptsCount: z.coerce.number().int().min(1).max(99),
  severity: z.enum(['critica', 'preventiva']),
  blockageOneLiner: z.string().trim().min(1).max(180),
  repeatedErrorPattern: z.string().trim().max(200).optional().default(''),
  quickIntervention: z.string().trim().min(1).max(240),
  suggestedMissionId: z.string().trim().max(64).optional().default(''),
});

export const BlockageAlertsOutputSchema = z.object({
  alerts: z.array(BlockageAlertItemSchema).max(12),
});

// =============================================================================
// 3. GENERADOR DE VARIACIONES DE EJERCICIOS
// =============================================================================

export const VALID_TEMPLATE_IDS = [
  'sequence-order',
  'loop-count',
  'if-choice',
  'python-code',
  'html-markup',
  'javascript-script',
];

export const EXERCISE_VARIATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    instructions: { type: 'string' },
    skill: { type: 'string' },
    templateId: { type: 'string', enum: VALID_TEMPLATE_IDS },
    missionId: { type: 'string' },
    difficultyLevel: {
      type: 'string',
      enum: ['Inicio', 'En camino', 'Explorador', 'Laboratorio'],
    },
    pedagogicalObjective: { type: 'string' },
    narrativeTheme: { type: 'string' },
    differentiationNotes: { type: 'string' },
    variationHighlights: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'title',
    'instructions',
    'skill',
    'templateId',
    'missionId',
    'difficultyLevel',
    'pedagogicalObjective',
    'narrativeTheme',
    'variationHighlights',
  ],
};

export const ExerciseVariationOutputSchema = z.object({
  title: z.string().trim().min(3).max(130),
  instructions: z.string().trim().min(10).max(460),
  skill: z.string().trim().min(1).max(50),
  templateId: z.enum(VALID_TEMPLATE_IDS),
  missionId: z.string().trim().min(1).max(80),
  difficultyLevel: z.enum(['Inicio', 'En camino', 'Explorador', 'Laboratorio']),
  pedagogicalObjective: z.string().trim().min(4).max(220),
  narrativeTheme: z.string().trim().min(2).max(100),
  differentiationNotes: z.string().trim().max(240).optional().default(''),
  variationHighlights: z.array(z.string().trim().min(2).max(140)).min(1).max(4),
});
