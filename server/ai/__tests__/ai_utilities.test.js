import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { clearMemoryAiCache } from '../aiCacheStore.js';
import { createAiRouter } from '../routes.js';
import {
  CauseEffectOutputSchema,
  MicroChallengeOutputSchema,
  ProgressiveHintOutputSchema,
} from '../schemas/studentSchemas.js';
import {
  BlockageAlertsOutputSchema,
  ExerciseVariationOutputSchema,
  GroupRadarOutputSchema,
} from '../schemas/teacherSchemas.js';

function createTestApp() {
  const app = express();
  app.use('/api', createAiRouter());
  return app;
}

describe('Utilidades Nativas de IA (Estudiante y Profesor) — Contratos JSON y Caché', () => {
  let prevGeminiKey;
  let prevGoogleKey;
  let prevOllamaUrl;

  beforeEach(() => {
    clearMemoryAiCache();
    prevGeminiKey = process.env.GEMINI_API_KEY;
    prevGoogleKey = process.env.GOOGLE_API_KEY;
    prevOllamaUrl = process.env.OLLAMA_URL;
    // Fuerza entorno determinista offline para tests rápidos y reproducibles sin llamadas externas
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    process.env.OLLAMA_URL = 'http://127.0.0.1:1';
    process.env.PIPO_AI_DISABLE_SPAWN = '1';
  });

  const restoreEnv = () => {
    delete process.env.PIPO_AI_DISABLE_SPAWN;
    if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
    else delete process.env.GEMINI_API_KEY;
    if (prevGoogleKey !== undefined) process.env.GOOGLE_API_KEY = prevGoogleKey;
    else delete process.env.GOOGLE_API_KEY;
    if (prevOllamaUrl !== undefined) process.env.OLLAMA_URL = prevOllamaUrl;
    else delete process.env.OLLAMA_URL;
  };

  it('POST /api/ai/student/micro-challenge devuelve un micro-reto válido y cacheable', async () => {
    try {
      const app = createTestApp();
      const payload = {
        missionId: 'python-loop',
        skill: 'Bucles',
        language: 'Python',
        challengeTitle: 'Iteración sobre el puente',
        codeOrBlocks: 'for paso in range(1):\n    avanzar()',
        errorHint: 'El robot se detuvo antes de la meta.',
        attempts: 2,
      };

      const res1 = await request(app).post('/api/ai/student/micro-challenge').send(payload);
      assert.equal(res1.status, 200);
      assert.equal(res1.body.cached, false);
      const parsed = MicroChallengeOutputSchema.safeParse(res1.body);
      assert.equal(parsed.success, true);
      assert.ok(res1.body.items.length >= 2);

      const res2 = await request(app).post('/api/ai/student/micro-challenge').send(payload);
      assert.equal(res2.status, 200);
      assert.equal(res2.body.cached, true);
    } finally {
      restoreEnv();
    }
  });

  it('POST /api/ai/student/progressive-hint soporta niveles 1, 2 y 3 con campos específicos', async () => {
    try {
      const app = createTestApp();
      const basePayload = {
        missionId: 'python-condition',
        skill: 'Condicionales',
        language: 'Python',
        challengeTitle: 'Desvío condicional',
        codeOrBlocks: 'if hay_pared():\n    girar_izquierda()\navanzar()',
        errorHint: 'Chocó con el borde superior.',
        attempts: 2,
      };

      const r1 = await request(app)
        .post('/api/ai/student/progressive-hint')
        .send({ ...basePayload, level: 1 });
      assert.equal(r1.status, 200);
      assert.equal(ProgressiveHintOutputSchema.safeParse(r1.body).success, true);
      assert.equal(r1.body.level, 1);

      const r2 = await request(app)
        .post('/api/ai/student/progressive-hint')
        .send({ ...basePayload, level: 2 });
      assert.equal(r2.status, 200);
      assert.equal(r2.body.level, 2);
      assert.ok(r2.body.focusTarget?.blockOrToken);

      const r3 = await request(app)
        .post('/api/ai/student/progressive-hint')
        .send({ ...basePayload, level: 3 });
      assert.equal(r3.status, 200);
      assert.equal(r3.body.level, 3);
      assert.ok(r3.body.analogousExample?.solutionSnippet);
    } finally {
      restoreEnv();
    }
  });

  it('POST /api/ai/student/cause-effect identifica el paso exacto de divergencia', async () => {
    try {
      const app = createTestApp();
      const res = await request(app).post('/api/ai/student/cause-effect').send({
        missionId: 'debug-sequence',
        skill: 'Secuencias',
        language: 'Bloques Blockly',
        challengeTitle: 'El giro equivocado',
        codeOrBlocks: 'avanzar -> girar izquierda -> avanzar',
        errorHint: 'Giró hacia el muro izquierdo.',
        attempts: 3,
      });

      assert.equal(res.status, 200);
      const parsed = CauseEffectOutputSchema.safeParse(res.body);
      assert.equal(parsed.success, true);
      assert.ok(res.body.steps.some((s) => s.status === 'divergence'));
      assert.ok(res.body.divergenceStepNumber >= 1);
    } finally {
      restoreEnv();
    }
  });

  it('POST /api/ai/teacher/group-radar calcula Top 3 falencias reales, actividad de 10 min y caché', async () => {
    try {
      const app = createTestApp();
      const payload = {
        group: '5° A',
        studentRoster: [
          { id: 1, name: 'Sofi', score: 68, weak: 'Bucles' },
          { id: 2, name: 'Mateo', score: 52, weak: 'Bucles' },
          { id: 3, name: 'Valeria', score: 74, weak: 'Condicionales' },
          { id: 5, name: 'Samuel', score: 58, weak: 'Secuencias' },
        ],
        submissions: [
          { studentName: 'Sofi', skill: 'Bucles', score: 60, attempts: 3, success: false },
          { studentName: 'Mateo', skill: 'Bucles', score: 45, attempts: 4, success: false },
          { studentName: 'Valeria', skill: 'Condicionales', score: 70, attempts: 2, success: false },
        ],
      };

      const res1 = await request(app).post('/api/ai/teacher/group-radar').send(payload);
      assert.equal(res1.status, 200);
      assert.equal(res1.body.cached, false);
      assert.equal(GroupRadarOutputSchema.safeParse(res1.body).success, true);
      assert.equal(res1.body.topWeakConcepts[0].concept, 'Bucles');
      assert.equal(res1.body.topWeakConcepts[0].affectedStudentsCount, 2);
      assert.equal(res1.body.topWeakConcepts[0].affectedPercentage, 50);
      assert.ok(res1.body.tenMinuteReviewActivity.timeline.length >= 2);

      const res2 = await request(app).post('/api/ai/teacher/group-radar').send(payload);
      assert.equal(res2.status, 200);
      assert.equal(res2.body.cached, true);
    } finally {
      restoreEnv();
    }
  });

  it('POST /api/ai/teacher/blockage-alerts detecta bloqueos repetitivos con resumen en 1 línea', async () => {
    try {
      const app = createTestApp();
      const res = await request(app).post('/api/ai/teacher/blockage-alerts').send({
        group: '5° A',
        studentRoster: [
          { id: 2, name: 'Mateo', score: 48, weak: 'Bucles' },
          { id: 3, name: 'Valeria', score: 95, weak: 'Secuencias' },
        ],
        submissions: [
          {
            studentId: 2,
            studentName: 'Mateo',
            assignmentTitle: 'Cruza el puente',
            skill: 'Bucles',
            score: 40,
            attempts: 4,
            success: false,
            feedback: 'Repite range(1) sin ajustar iteraciones.',
          },
        ],
      });

      assert.equal(res.status, 200);
      assert.equal(BlockageAlertsOutputSchema.safeParse(res.body).success, true);
      assert.equal(res.body.alerts.length, 1);
      assert.equal(res.body.alerts[0].studentName, 'Mateo');
      assert.equal(res.body.alerts[0].severity, 'critica');
      assert.ok(res.body.alerts[0].blockageOneLiner.length <= 180);
    } finally {
      restoreEnv();
    }
  });

  it('POST /api/ai/teacher/exercise-variation conserva formato exacto de plataforma', async () => {
    try {
      const app = createTestApp();
      const res = await request(app).post('/api/ai/teacher/exercise-variation').send({
        assignmentId: 'db-12',
        title: 'Cruza el puente con bucles',
        instructions: 'Usa repetir para cruzar 3 casillas hasta la estrella.',
        skill: 'Bucles',
        templateId: 'loop-count',
        missionId: 'loop-bridge',
        level: 'Inicio',
        group: '5° A',
        variationSeed: 1,
      });

      assert.equal(res.status, 200);
      assert.equal(ExerciseVariationOutputSchema.safeParse(res.body).success, true);
      assert.equal(res.body.skill, 'Bucles');
      assert.equal(res.body.templateId, 'loop-count');
      assert.equal(res.body.missionId, 'loop-bridge');
      assert.notEqual(res.body.title, 'Cruza el puente con bucles');
    } finally {
      restoreEnv();
    }
  });
});
