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
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/subscription_management', {
    serverSelectionTimeoutMS: 5000,
  })
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
  });
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err.message);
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
