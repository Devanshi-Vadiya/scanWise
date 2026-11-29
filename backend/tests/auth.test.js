const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const request = require('supertest');

// Configure isolated test environment variables before loading app
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/barcode_compare_test_auth';

const app = require('../src/app');
const User = require('../src/models/User');

test.before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await User.deleteMany({});
});

test.after(async () => {
  await User.deleteMany({});
  await mongoose.disconnect();
});

let savedToken = '';

test('1. Registers a new user and never exposes passwordHash', async () => {
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    confirmPassword: 'password123',
  });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'test@example.com');
  assert.equal(res.body.user.fullName, 'Test User');
  assert.equal(res.body.user.passwordHash, undefined);
  assert.equal(res.body.user.password, undefined);

  // Verify stored password in MongoDB is a bcrypt hash, not plain text
  const dbUser = await User.findOne({ email: 'test@example.com' }).select('+passwordHash');
  assert.ok(dbUser);
  assert.notEqual(dbUser.passwordHash, 'password123');
  assert.ok(dbUser.passwordHash.startsWith('$2'));

  savedToken = res.body.token;
});

test('2. Rejects duplicate email registration with 409', async () => {
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'Duplicate User',
    email: 'TEST@example.com',
    password: 'password123',
    confirmPassword: 'password123',
  });

  assert.equal(res.status, 409);
  assert.ok(res.body.error);
});

test('3. Rejects invalid registration input with 400', async () => {
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'A',
    email: 'not-an-email',
    password: '123',
    confirmPassword: '456',
  });

  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('4. Logs in an existing user with valid credentials', async () => {
  const res = await request(app).post('/api/auth/login').send({
    email: 'test@example.com',
    password: 'password123',
  });

  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'test@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
  savedToken = res.body.token;
});

test('5. Rejects incorrect password with 401', async () => {
  const res = await request(app).post('/api/auth/login').send({
    email: 'test@example.com',
    password: 'wrong-password',
  });

  assert.equal(res.status, 401);
  assert.equal(res.body.error, 'Invalid email or password.');
});

test('6. Rejects unknown email with 401', async () => {
  const res = await request(app).post('/api/auth/login').send({
    email: 'nobody@example.com',
    password: 'password123',
  });

  assert.equal(res.status, 401);
  assert.equal(res.body.error, 'Invalid email or password.');
});

test('7. GET /api/auth/me returns authenticated user with valid JWT', async () => {
  const res = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${savedToken}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.user.email, 'test@example.com');
  assert.equal(res.body.user.fullName, 'Test User');
  assert.equal(res.body.user.passwordHash, undefined);
});

test('8. GET /api/auth/me rejects missing or invalid JWT with 401', async () => {
  const missing = await request(app).get('/api/auth/me');
  assert.equal(missing.status, 401);

  const invalid = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.jwt.token');
  assert.equal(invalid.status, 401);
});
