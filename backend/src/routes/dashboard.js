const express = require('express');
const ScanHistory = require('../models/ScanHistory');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Every dashboard endpoint requires a valid JWT
router.use(requireAuth);

// GET /api/dashboard — user-specific statistics and recent 3 sessions
router.get('/', async (req, res, next) => {
  try {
    const userSessions = await ScanHistory.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    let totalProductsScanned = 0;
    let safeCount = 0;
    let cautionCount = 0;
    let blockedCount = 0;

    for (const session of userSessions) {
      totalProductsScanned += Array.isArray(session.products)
        ? session.products.length
        : 0;

      if (Array.isArray(session.rankedResults)) {
        for (const ranked of session.rankedResults) {
          if (ranked.verdict === 'safe') safeCount += 1;
          else if (ranked.verdict === 'caution') cautionCount += 1;
          else if (ranked.verdict === 'blocked') blockedCount += 1;
        }
      }
    }

    return res.status(200).json({
      stats: {
        totalSessions: userSessions.length,
        totalProductsScanned,
        safeCount,
        cautionCount,
        blockedCount,
      },
      recentSessions: userSessions.slice(0, 3),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
