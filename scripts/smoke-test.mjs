// End-to-end smoke test for every API route.
// Usage: start the app (npm run dev), then: node scripts/smoke-test.mjs [baseUrl]
// Calls Gemini a few times, so it uses a little of your API quota.
import assert from 'node:assert/strict';

const base = process.argv[2] || 'http://localhost:3000';
const api = (path, init) => fetch(base + '/api/math-problem' + path, init).then(async r => ({ status: r.status, body: await r.json() }));
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const fakeId = '00000000-0000-4000-8000-000000000000';

async function step(name, fn) {
  try { await fn(); console.log('pass', name); }
  catch (e) { console.log('FAIL', name, '-', e.message); process.exitCode = 1; }
}

let before, problem;

await step('history loads with numeric score', async () => {
  const r = await api('/history?limit=5');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body.history));
  for (const k of ['total_score', 'problems_attempted', 'problems_solved']) assert.equal(typeof r.body.score[k], 'number', k);
  before = r.body.score;
});

await step('history clamps a bad limit', async () => {
  const r = await api('/history?limit=abc');
  assert.equal(r.status, 200);
});

await step('generate rejects an invalid difficulty', async () => {
  const r = await post('', { difficulty: 'impossible', problem_type: 'addition' });
  assert.equal(r.status, 500); // existing behaviour: validation errors use the generic error path
});

await step('generate creates a problem', async () => {
  const r = await post('', { difficulty: 'easy', problem_type: 'addition' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(r.body.session_id, /^[0-9a-f-]{36}$/);
  assert.equal(typeof r.body.correct_answer, 'number');
  assert.equal(r.body.score_value, 10);
  problem = r.body;
});

await step('hints come back in order', async () => {
  const r = await api('/hints?sessionId=' + problem.session_id);
  assert.equal(r.status, 200);
  assert.ok(r.body.hints.length >= 1);
  assert.deepEqual(r.body.hints.map(h => h.hint_order), [...r.body.hints.map(h => h.hint_order)].sort((a, b) => a - b));
});

await step('hints: unknown and malformed ids give 404', async () => {
  assert.equal((await api('/hints?sessionId=' + fakeId)).status, 404);
  assert.equal((await api('/hints?sessionId=not-a-uuid')).status, 404);
});

await step('submit rejects a non-numeric answer', async () => {
  assert.equal((await post('/submit', { session_id: problem.session_id, user_answer: 'twelve' })).status, 400);
  assert.equal((await post('/submit', { session_id: problem.session_id, user_answer: '' })).status, 400);
});

await step('submit: unknown session gives 404', async () => {
  assert.equal((await post('/submit', { session_id: fakeId, user_answer: 1 })).status, 404);
});

await step('submit a wrong answer', async () => {
  const r = await post('/submit', { session_id: problem.session_id, user_answer: problem.correct_answer + 1 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.is_correct, false);
});

await step('submit the correct answer', async () => {
  const r = await post('/submit', { session_id: problem.session_id, user_answer: problem.correct_answer });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.is_correct, true);
  assert.ok(r.body.feedback.length > 0);
});

await step('score updates live after a correct answer', async () => {
  const r = await api('/history?limit=5');
  assert.equal(r.body.score.total_score, before.total_score + 10);
  assert.equal(r.body.score.problems_solved, before.problems_solved + 1);
  const row = r.body.history.find(h => h.id === problem.session_id);
  assert.ok(row && row.submission, 'new problem appears in history with its submission');
  assert.equal(typeof row.correct_answer, 'number');
});

await step('solution is generated, then served from the database', async () => {
  const a = await api('/solution?sessionId=' + problem.session_id);
  assert.equal(a.status, 200, JSON.stringify(a.body));
  const b = await api('/solution?sessionId=' + problem.session_id);
  assert.equal(b.body.solution, a.body.solution);
});

await step('solution: unknown session gives 404', async () => {
  assert.equal((await api('/solution?sessionId=' + fakeId)).status, 404);
});
