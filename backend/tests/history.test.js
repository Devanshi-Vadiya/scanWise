const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const request = require('supertest');

process.env.JWT_SECRET =
  process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/barcode_compare_test_history';

const app = require('../src/app');
const User = require('../src/models/User');
const ScanHistory = require('../src/models/ScanHistory');

function buildProduct(barcode, name, allergens = [], kcalPerServing = 200) {
  return {
    barcode,
    name,
    kcalPerServing,
    kcalPer100g: kcalPerServing * 2,
    allergens,
    traces: [],
    allergenDataKnown: true,
    nutriScore: 'b',
  };
}

function buildRanked(product, verdict = 'safe', isBestFit = false, deviation = 50) {
  return {
    product,
    verdict,
    verdictReasons: verdict === 'blocked' ? { blockedBy: ['Milk'] } : {},
    basis: 'serving',
    caloriesForBasis: product.kcalPerServing,
    deviation,
    isBestFit,
  };
}

let tokenA = '';
let userAId = '';
let tokenB = '';
let sessionAId = '';

test.before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await ScanHistory.deleteMany({});
  await User.deleteMany({});
});

test.after(async () => {
  await ScanHistory.deleteMany({});
  await User.deleteMany({});
  await mongoose.disconnect();
});

test('1. Protects /api/history and /api/dashboard when unauthenticated', async () => {
  const histRes = await request(app).get('/api/history');
  assert.equal(histRes.status, 401);

  const dashRes = await request(app).get('/api/dashboard');
  assert.equal(dashRes.status, 401);

  const postRes = await request(app).post('/api/history').send({});
  assert.equal(postRes.status, 401);
});

test('2. Account A registers, logs in, and saves 3 scanned products', async () => {
  const regA = await request(app).post('/api/auth/register').send({
    fullName: 'Alice Account',
    email: 'alice@example.com',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(regA.status, 201);
  userAId = regA.body.user.id;

  const loginA = await request(app).post('/api/auth/login').send({
    email: 'alice@example.com',
    password: 'password123',
  });
  assert.equal(loginA.status, 200);
  tokenA = loginA.body.token;

  const p1 = buildProduct('111', 'Oat Bar', [], 220);
  const p2 = buildProduct('222', 'Milk Choc', ['en:milk'], 250);
  const p3 = buildProduct('333', 'Granola', [], 260);

  const saveA = await request(app)
    .post('/api/history')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({
      calorieTarget: 250,
      selectedAllergenChips: ['milk'],
      chosenBasis: 'serving',
      products: [p1, p2, p3],
      rankedResults: [
        buildRanked(p3, 'safe', true, 10),
        buildRanked(p1, 'safe', false, 30),
        buildRanked(p2, 'blocked', false, 0),
      ],
    });

  assert.equal(saveA.status, 201);
  sessionAId = saveA.body.session.id;

  const dashA = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${tokenA}`);

  assert.equal(dashA.status, 200);
  assert.equal(dashA.body.stats.totalSessions, 1);
  assert.equal(dashA.body.stats.totalProductsScanned, 3);
  assert.equal(dashA.body.stats.safeCount, 2);
  assert.equal(dashA.body.stats.blockedCount, 1);
  assert.equal(dashA.body.recentSessions.length, 1);
});

test('3. Account B has empty history and independent dashboard before scanning', async () => {
  const regB = await request(app).post('/api/auth/register').send({
    fullName: 'Bob Account',
    email: 'bob@example.com',
    password: 'password123',
    confirmPassword: 'password123',
  });
  assert.equal(regB.status, 201);
  tokenB = regB.body.token;

  const histB = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(histB.status, 200);
  assert.equal(histB.body.sessions.length, 0);

  const dashB = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(dashB.status, 200);
  assert.equal(dashB.body.stats.totalSessions, 0);
  assert.equal(dashB.body.stats.totalProductsScanned, 0);
  assert.equal(dashB.body.recentSessions.length, 0);
});

test('4. Account B scans 2 products and ignores spoofed userId in body', async () => {
  const b1 = buildProduct('444', 'Apple Chips', [], 140);
  const b2 = buildProduct('555', 'Rice Cakes', [], 100);

  const saveB = await request(app)
    .post('/api/history')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({
      userId: userAId, // Spoofing attempt must be ignored!
      calorieTarget: 150,
      selectedAllergenChips: [],
      chosenBasis: 'serving',
      products: [b1, b2],
      rankedResults: [
        buildRanked(b1, 'safe', true, 10),
        buildRanked(b2, 'safe', false, 50),
      ],
    });

  assert.equal(saveB.status, 201);

  const dashB = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(dashB.status, 200);
  assert.equal(dashB.body.stats.totalSessions, 1);
  assert.equal(dashB.body.stats.totalProductsScanned, 2);
});

test('5. Account B cannot view or delete Account A records', async () => {
  const getRes = await request(app)
    .get(`/api/history/${sessionAId}`)
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(getRes.status, 404);

  const delRes = await request(app)
    .delete(`/api/history/${sessionAId}`)
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(delRes.status, 404);

  // Confirm Account A still owns and sees its record
  const verifyA = await request(app)
    .get(`/api/history/${sessionAId}`)
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(verifyA.status, 200);
  assert.equal(verifyA.body.session.products.length, 3);
});

test('6. Re-logging into Account A and Account B preserves independent histories', async () => {
  const reloginA = await request(app).post('/api/auth/login').send({
    email: 'alice@example.com',
    password: 'password123',
  });
  assert.equal(reloginA.status, 200);

  const histA = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${reloginA.body.token}`);
  assert.equal(histA.status, 200);
  assert.equal(histA.body.sessions.length, 1);
  assert.equal(histA.body.sessions[0].products.length, 3);

  const reloginB = await request(app).post('/api/auth/login').send({
    email: 'bob@example.com',
    password: 'password123',
  });
  assert.equal(reloginB.status, 200);

  const histB = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${reloginB.body.token}`);
  assert.equal(histB.status, 200);
  assert.equal(histB.body.sessions.length, 1);
  assert.equal(histB.body.sessions[0].products.length, 2);
});

test('7. Clear history deletes only the current user records', async () => {
  const clearB = await request(app)
    .delete('/api/history')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(clearB.status, 200);
  assert.equal(clearB.body.deletedCount, 1);

  const histB = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(histB.body.sessions.length, 0);

  // Account A's 3-product session must remain untouched
  const histA = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(histA.body.sessions.length, 1);
  assert.equal(histA.body.sessions[0].products.length, 3);
});
