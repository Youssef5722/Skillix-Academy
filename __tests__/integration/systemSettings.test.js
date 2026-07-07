// __tests__/integration/systemSettings.test.js
import request from 'supertest';
import app from '../../index.js';
import { clearAllCollections, createAdmin, createStudent, getToken } from '../setup/helpers.js';
import SystemSettingModel from '../../database/models/systemSetting.model.js';

describe('System Settings — Integration', () => {
  beforeEach(async () => {
    await clearAllCollections();
    await SystemSettingModel.deleteMany({});
  });

  it('GET /api/v1/settings/public — no auth required → 200 (only category: "general")', async () => {
    await SystemSettingModel.create({ key: 'site_name', value: 'Sillix Academy', category: 'general' });
    await SystemSettingModel.create({ key: 'payment_gateway', value: 'stripe', category: 'payment' });

    const res = await request(app).get('/api/v1/settings/public');
    
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].key).toBe('site_name');
  });

  it('GET /api/v1/settings — admin only → 200 (all settings)', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    await SystemSettingModel.create({ key: 'site_name', value: 'Sillix Academy', category: 'general' });
    await SystemSettingModel.create({ key: 'payment_gateway', value: 'stripe', category: 'payment' });

    const res = await request(app)
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('GET /api/v1/settings — student blocked → 403', async () => {
    const student = await createStudent();
    const token = getToken(student);

    const res = await request(app)
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('PUT /api/v1/settings/:key — creates if not exists → 200/201 (upsert)', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    const res = await request(app)
      .put('/api/v1/settings/new_setting')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: '123', category: 'general' });

    expect([200, 201]).toContain(res.status);

    const setting = await SystemSettingModel.findOne({ key: 'new_setting' });
    expect(setting).not.toBeNull();
    expect(setting.value).toBe('123');
  });

  it('PUT /api/v1/settings/:key — updates if exists → 200', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    await SystemSettingModel.create({ key: 'existing', value: 'old', category: 'general' });

    const res = await request(app)
      .put('/api/v1/settings/existing')
      .set('Authorization', `Bearer ${token}`)
      .send({ value: 'new', category: 'general' });

    expect(res.status).toBe(200);

    const setting = await SystemSettingModel.findOne({ key: 'existing' });
    expect(setting.value).toBe('new');
  });

  it('DELETE /api/v1/settings/:key — admin deletes → 200', async () => {
    const admin = await createAdmin();
    const token = getToken(admin);

    await SystemSettingModel.create({ key: 'to_delete', value: '1', category: 'general' });

    const res = await request(app)
      .delete('/api/v1/settings/to_delete')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);

    const setting = await SystemSettingModel.findOne({ key: 'to_delete' });
    expect(setting).toBeNull();
  });

  it('Model has no isPublic field — public = category:"general"', async () => {
    const setting = await SystemSettingModel.create({ key: 'test', value: 'v', category: 'general' });
    expect(setting.isPublic).toBeUndefined();
    expect(setting.category).toBe('general');
  });
});
