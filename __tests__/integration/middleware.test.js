// __tests__/integration/middleware.test.js
import request from 'supertest';
import app from '../../index.js';

describe('Middleware & Global Error Handling', () => {
  it('GET /nonexistent-route — 404 handler', async () => {
    const res = await request(app).get('/api/v1/nonexistent-route');
    expect(res.status).toBe(404);
  });

  it('GET /health — no auth required', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /health — uptime is a positive number', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(typeof res.body.data.uptime).toBe('number');
    expect(res.body.data.uptime).toBeGreaterThan(0);
  });

  it('POST any route with invalid JSON body', async () => {
    const res = await request(app)
      .post('/api/v1/user/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "badjson,'); // Malformed JSON
    expect(res.status).toBe(400);
  });

  it('POST /api/v1/user/login — 9 rapid requests same IP → 9th returns 429', async () => {
    let status429Reached = false;
    for (let i = 0; i < 9; i++) {
      const res = await request(app)
        .post('/api/v1/user/login')
        .send({ email: 'test@test.com', password: 'password123' });
      if (res.status === 429) {
        status429Reached = true;
      }
    }
    expect(status429Reached).toBe(true);
  });
});
