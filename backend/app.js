const express = require('express');
const cors = require('cors');

const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

const app = express();

// 1. Global request logger
app.use(requestLogger);

// 2. CORS with exposed X-Cache header for frontend/API inspection
app.use(
  cors({
    origin: true,
    exposedHeaders: ['X-Cache'],
  })
);

// 3. Body parser
app.use(express.json());

// 4. Health check & API v1 routes
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'SwiftParcel API is healthy' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 5. 404 & global error handler (must be registered last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
