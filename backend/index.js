'use strict';

require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const mongoose = require('mongoose');
const cors = require('cors');

const indexRouter = require('./routes/index');
const authRouter = require('./routes/auth');
const subsRouter = require('./routes/subscriptions');
const { securityHeaders } = require('./middlewares/securityHeaders');

const app = express();
app.disable('x-powered-by');
// Behind a single proxy (Render/Netlify etc.) so req.ip is the real client
// for rate limiting.
app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(logger(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const DEFAULT_ORIGINS = [
  'https://subscription-manager-frontend.onrender.com',
  'https://subscriptionmanager.netlify.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];
const envOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const allowedOrigins = new Set([...DEFAULT_ORIGINS, ...envOrigins]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (no Origin header) and listed origins.
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

// A Mongo outage must not stop the process listening: /health keeps
// responding (reporting db: "disconnected") until the DB is back.
// The connection promise is cached on `global` so serverless invocations
// (Vercel) reuse one Mongoose connection instead of reconnecting per request.
function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (global.__subscriptionManagerDbPromise) return global.__subscriptionManagerDbPromise;

  const uri =
    process.env.MONGO_URI ||
    (process.env.NODE_ENV === 'production'
      ? null
      : 'mongodb://localhost:27017/subscription_management');
  if (!uri) {
    console.error('MONGO_URI is not set; database routes will return 503');
    return Promise.resolve(null);
  }

  global.__subscriptionManagerDbPromise = mongoose
    .connect(uri, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
      console.log('Connected to MongoDB');
      return mongoose.connection;
    })
    .catch((err) => {
      console.error('Failed to connect to MongoDB:', err.message);
      global.__subscriptionManagerDbPromise = null;
      return null;
    });
  return global.__subscriptionManagerDbPromise;
}
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err.message);
});
connectDB();

// API routes wait (briefly) for the DB so a cold serverless start does not
// fail the first request; health/root always answer immediately.
app.use(async (req, res, next) => {
  if (req.path === '/' || req.path === '/health') return next();
  if (mongoose.connection.readyState === 1) return next();
  const connection = await Promise.race([
    connectDB(),
    new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
  if (!connection || mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Database unavailable. Please try again shortly.' });
  }
  return next();
});

app.use('/', indexRouter);
app.use('/auth', authRouter);
app.use('/subscriptions', subsRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body too large' });
  }
  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 8080;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;
