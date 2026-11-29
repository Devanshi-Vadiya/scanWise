const mongoose = require('mongoose');

const productSnapshotSchema = new mongoose.Schema(
  {
    barcode: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    image: { type: String },
    kcalPerServing: { type: Number },
    kcalPer100g: { type: Number },
    proteinPerServing: { type: Number },
    proteinPer100g: { type: Number },
    sugarPerServing: { type: Number },
    sugarPer100g: { type: Number },
    fatPerServing: { type: Number },
    fatPer100g: { type: Number },
    saltPerServing: { type: Number },
    saltPer100g: { type: Number },
    servingSize: { type: String },
    allergens: { type: [String], default: [] },
    traces: { type: [String], default: [] },
    allergenDataKnown: { type: Boolean, required: true },
    nutriScore: { type: String },
    labelsTags: { type: [String], default: undefined },
    ingredientsAnalysisTags: { type: [String], default: undefined },
    ingredientsText: { type: String },
    novaGroup: { type: Number },
    additives: { type: [String], default: undefined },
  },
  { _id: false }
);

const verdictReasonsSchema = new mongoose.Schema(
  {
    blockedBy: { type: [String], default: undefined },
    tracesOf: { type: [String], default: undefined },
    allergenDataUnavailable: { type: Boolean },
    dietaryConflicts: { type: [String], default: undefined },
    dietaryUncertain: { type: [String], default: undefined },
  },
  { _id: false }
);

const macrosSnapshotSchema = new mongoose.Schema(
  {
    protein: { type: Number },
    sugar: { type: Number },
    fat: { type: Number },
    salt: { type: Number },
  },
  { _id: false }
);

const rankedResultSnapshotSchema = new mongoose.Schema(
  {
    product: { type: productSnapshotSchema, required: true },
    verdict: {
      type: String,
      enum: ['safe', 'caution', 'blocked'],
      required: true,
    },
    verdictReasons: { type: verdictReasonsSchema, default: {} },
    basis: {
      type: String,
      enum: ['serving', '100g'],
      required: true,
    },
    caloriesForBasis: { type: Number },
    macrosForBasis: { type: macrosSnapshotSchema, default: undefined },
    deviation: { type: Number, default: null },
    isBestFit: { type: Boolean, required: true },
  },
  { _id: false }
);

const scanHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    calorieTarget: {
      type: Number,
      required: [true, 'Calorie target is required'],
      min: [1, 'Calorie target must be greater than 0'],
    },
    selectedAllergenChips: {
      type: [String],
      default: [],
    },
    customAllergen: {
      type: String,
      trim: true,
    },
    dietaryPreferences: {
      type: [String],
      default: undefined,
    },
    macroGoal: {
      type: String,
      enum: ['none', 'max_protein', 'min_sugar', 'min_salt'],
      default: undefined,
    },
    chosenBasis: {
      type: String,
      enum: ['serving', '100g'],
      required: true,
    },
    products: {
      type: [productSnapshotSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one scanned product is required.',
      },
    },
    rankedResults: {
      type: [rankedResultSnapshotSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Ranked results are required.',
      },
    },
  },
  {
    timestamps: true,
  }
);

scanHistorySchema.index({ userId: 1, createdAt: -1 });

scanHistorySchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    ret.createdAt =
      ret.createdAt instanceof Date
        ? ret.createdAt.getTime()
        : Date.now();
    delete ret._id;
    delete ret.__v;
    delete ret.updatedAt;
    delete ret.userId;
    return ret;
  },
});

const ScanHistory = mongoose.model('ScanHistory', scanHistorySchema);

module.exports = ScanHistory;
