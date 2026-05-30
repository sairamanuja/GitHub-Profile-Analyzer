import { Router } from 'express';
import {
  analyzeProfileController,
  compareProfilesController,
  deleteProfileController,
  getAllProfilesController,
  getProfileController,
  getProfileLanguagesController,
  getProfileRecommendationsController,
  getProfileReportController,
  getTopRepositoriesController,
  leaderboardController,
  reanalyzeProfileController,
  searchController,
  statsController
} from '../controllers/profile.controller.js';
import validationMiddleware from '../middlewares/validation.middleware.js';
import {
  compareValidator,
  leaderboardValidator,
  profileListValidator,
  searchValidator,
  usernameValidator
} from '../validators/profile.validator.js';

const router = Router();

router.post('/:username/analyze', usernameValidator, validationMiddleware, analyzeProfileController);
router.put('/:username/reanalyze', usernameValidator, validationMiddleware, reanalyzeProfileController);
router.get('/:username/languages', usernameValidator, validationMiddleware, getProfileLanguagesController);
router.get('/:username/top-repositories', usernameValidator, validationMiddleware, getTopRepositoriesController);
router.get('/:username/recommendations', usernameValidator, validationMiddleware, getProfileRecommendationsController);
router.get('/:username/report', usernameValidator, validationMiddleware, getProfileReportController);
router.delete('/:username', usernameValidator, validationMiddleware, deleteProfileController);
router.get('/', profileListValidator, validationMiddleware, getAllProfilesController);
router.get('/:username', usernameValidator, validationMiddleware, getProfileController);

export const analyticsRouter = Router();

analyticsRouter.post('/compare', compareValidator, validationMiddleware, compareProfilesController);
analyticsRouter.get('/leaderboard', leaderboardValidator, validationMiddleware, leaderboardController);
analyticsRouter.get('/stats', statsController);
analyticsRouter.get('/search', searchValidator, validationMiddleware, searchController);

export default router;
