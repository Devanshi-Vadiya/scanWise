const mongoose = require('mongoose');

function sanitizeMongoError(message) {
  if (typeof message !== 'string') return 'Unknown database error';
  return message.replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+)@/gi, '$1***:***@');
}

let listenersRegistered = false;
let connectPromise = null;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', sanitizeMongoError(err?.message));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
    connectPromise = null;
  });
}

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (connectPromise) {
    return connectPromise;
  }

  const uri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined.');
  }

  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error(
      'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".'
    );
  }

  registerConnectionListeners();

  connectPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
    .then(() => {
      console.log(
        `Connected to MongoDB (database: ${mongoose.connection.name})`
      );
    })
    .catch((err) => {
      connectPromise = null;
      throw new Error(
        `Database connection failed: ${sanitizeMongoError(err?.message)}`
      );
    });

  return connectPromise;
}

async function disconnectDatabase() {
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDatabase, disconnectDatabase, sanitizeMongoError };
