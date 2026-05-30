import dotenv from 'dotenv';
import express from 'express';
import errorMiddleware from './middlewares/error.middleware.js';
import profileRoutes, { analyticsRouter } from './routes/profile.routes.js';

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'GitHub Profile Analyzer API is running'
  });
});

app.use('/api/profiles', profileRoutes);
app.use('/api', analyticsRouter);

app.use((req, res, next) => {
  const error = new Error('Route not found');
  error.statusCode = 404;
  error.isOperational = true;
  return next(error);
});

app.use(errorMiddleware);

export default app;
