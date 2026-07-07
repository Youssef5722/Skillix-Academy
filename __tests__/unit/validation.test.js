// __tests__/unit/validation.test.js
import { registerSchema, loginSchema } from '../../src/modules/user/user.validation.js';
import { createContentValidation } from '../../src/modules/content/content.validation.js';

describe('Validation — registerSchema', () => {
  const validPayload = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'Password1!',
    role: 'student',
    phone: '01012345678',
    dateOfBirth: new Date('1995-01-01'),
  };

  it('valid register payload passes without error', () => {
    const { error } = registerSchema.validate(validPayload);
    expect(error).toBeUndefined();
  });

  it('missing email fails with Joi error on email field', () => {
    const { error } = registerSchema.validate({ ...validPayload, email: undefined });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('email');
  });

  it('invalid email format fails', () => {
    const { error } = registerSchema.validate({ ...validPayload, email: 'not-an-email' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('email');
  });

  it('password too short (fewer than 8 chars) fails', () => {
    const { error } = registerSchema.validate({ ...validPayload, password: 'Ab1' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('password');
  });

  it('password without digit fails pattern check', () => {
    const { error } = registerSchema.validate({ ...validPayload, password: 'NoDigitPassword' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('password');
  });

  it('missing name fails', () => {
    const { error } = registerSchema.validate({ ...validPayload, name: undefined });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('name');
  });

  it('invalid role fails', () => {
    const { error } = registerSchema.validate({ ...validPayload, role: 'superuser' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('role');
  });

  it('invalid Egyptian phone number fails', () => {
    const { error } = registerSchema.validate({ ...validPayload, phone: '1234567890' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('phone');
  });

  it('future dateOfBirth fails', () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 5);
    const { error } = registerSchema.validate({ ...validPayload, dateOfBirth: future });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('dateOfBirth');
  });
});

describe('Validation — loginSchema', () => {
  it('valid login payload passes', () => {
    const { error } = loginSchema.validate({ email: 'test@test.com', password: 'AnyPass1' });
    expect(error).toBeUndefined();
  });

  it('missing email fails', () => {
    const { error } = loginSchema.validate({ password: 'AnyPass1' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('email');
  });

  it('missing password fails', () => {
    const { error } = loginSchema.validate({ email: 'test@test.com' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('password');
  });
});

describe('Validation — createContentValidation', () => {
  const validContent = {
    sessionId: '507f1f77bcf86cd799439011',
    contentType: 'text',
    title: 'Test Content',
    order: 1,
    payload: { textContent: 'Some text here' },
  };

  it('valid content payload passes', () => {
    const { error } = createContentValidation.validate(validContent);
    expect(error).toBeUndefined();
  });

  it('invalid contentType fails', () => {
    const { error } = createContentValidation.validate({ ...validContent, contentType: 'stream' });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('contentType');
  });

  it('all valid contentTypes are accepted', () => {
    const validTypes = ['video', 'pdf', 'audio', 'link', 'text', 'quiz', 'assignment'];
    validTypes.forEach((type) => {
      // Each type needs its own payload — just check contentType validation not payload
      const { error } = createContentValidation.validate({ ...validContent, contentType: type }, { abortEarly: false });
      // contentType itself should not be in errors
      if (error) {
        const hasContentTypeError = error.details.some((d) => d.path.includes('contentType'));
        expect(hasContentTypeError).toBe(false);
      }
    });
  });

  it('missing sessionId fails', () => {
    const { error } = createContentValidation.validate({ ...validContent, sessionId: undefined });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('sessionId');
  });

  it('missing title fails', () => {
    const { error } = createContentValidation.validate({ ...validContent, title: undefined });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('title');
  });

  it('missing contentType fails', () => {
    const { error } = createContentValidation.validate({ ...validContent, contentType: undefined });
    expect(error).toBeDefined();
    expect(error.details[0].path).toContain('contentType');
  });
});
