const express = require('express');
const mongoose = require('mongoose');
const ScanHistory = require('../models/ScanHistory');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Every history route requires a valid JWT
router.use(requireAuth);

// GET /api/history — return only the authenticated user's scan history
router.get('/', async (req, res, next) => {
  try {
    const sessions = await ScanHistory.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });
    return res.status(200).json({ sessions });
  } catch (err) {
    next(err);
  }
});

// GET /api/history/:id — return one record only if owned by req.user._id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid history record ID.' });
    }

    const session = await ScanHistory.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!session) {
      return res.status(404).json({ error: 'History record not found.' });
    }

    return res.status(200).json({ session });
  } catch (err) {
    next(err);
  }
});

// POST /api/history — save a comparison session owned strictly by req.user._id
router.post('/', async (req, res, next) => {
  try {
    const {
      calorieTarget,
      selectedAllergenChips,
      customAllergen,
      dietaryPreferences,
      macroGoal,
      chosenBasis,
      products,
      rankedResults,
    } = req.body || {};

    if (
      typeof calorieTarget !== 'number' ||
      Number.isNaN(calorieTarget) ||
      calorieTarget <= 0
    ) {
      return res
        .status(400)
        .json({ error: 'Calorie target must be a number greater than 0.' });
    }

    if (chosenBasis !== 'serving' && chosenBasis !== '100g') {
      return res
        .status(400)
        .json({ error: 'Invalid calorie basis.' });
    }

    if (!Array.isArray(products) || products.length === 0) {
      return res
        .status(400)
        .json({ error: 'At least one product is required.' });
    }

    if (!Array.isArray(rankedResults) || rankedResults.length === 0) {
      return res
        .status(400)
        .json({ error: 'Ranked results are required.' });
    }

    const sanitizedRanked = rankedResults.map((item) => ({
      ...item,
      deviation:
        typeof item?.deviation === 'number' && Number.isFinite(item.deviation)
          ? item.deviation
          : null,
    }));

    // Always derive ownership from verified JWT (req.user._id), never req.body.userId
    const created = await ScanHistory.create({
      userId: req.user._id,
      calorieTarget,
      selectedAllergenChips: Array.isArray(selectedAllergenChips)
        ? selectedAllergenChips
        : [],
      customAllergen:
        typeof customAllergen === 'string' && customAllergen.trim()
          ? customAllergen.trim()
          : undefined,
      dietaryPreferences:
        Array.isArray(dietaryPreferences) && dietaryPreferences.length > 0
          ? dietaryPreferences
          : undefined,
      macroGoal:
        typeof macroGoal === 'string' && macroGoal !== 'none'
          ? macroGoal
          : undefined,
      chosenBasis,
      products,
      rankedResults: sanitizedRanked,
    });

    return res.status(201).json({ session: created });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/:id — delete only if owned by req.user._id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid history record ID.' });
    }

    const deleted = await ScanHistory.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ error: 'History record not found.' });
    }

    return res.status(200).json({ deletedId: id });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history — clear only the authenticated user's history
router.delete('/', async (req, res, next) => {
  try {
    const result = await ScanHistory.deleteMany({ userId: req.user._id });
    return res.status(200).json({ deletedCount: result.deletedCount || 0 });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
