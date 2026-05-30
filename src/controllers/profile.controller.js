import {
  analyzeProfile,
  compareProfiles,
  deleteProfile,
  getAllProfiles,
  getLeaderboardData,
  getProfile,
  getProfileLanguages,
  getProfileRecommendations,
  getProfileReport,
  getStats,
  getTopRepositories,
  reanalyzeProfile,
  searchStoredProfiles
} from '../services/profile.service.js';
import { listResponse, successResponse } from '../utils/response.js';

export const analyzeProfileController = async (req, res, next) => {
  try {
    const profile = await analyzeProfile(req.params.username);
    return successResponse(res, 'Profile analyzed successfully', profile, 201);
  } catch (error) {
    return next(error);
  }
};

export const reanalyzeProfileController = async (req, res, next) => {
  try {
    const profile = await reanalyzeProfile(req.params.username);
    return successResponse(res, 'Profile reanalyzed successfully', profile);
  } catch (error) {
    return next(error);
  }
};

export const getAllProfilesController = async (req, res, next) => {
  try {
    const result = await getAllProfiles(req.query);

    return res.status(200).json({
      success: true,
      count: result.data.length,
      pagination: result.pagination,
      data: result.data
    });
  } catch (error) {
    return next(error);
  }
};

export const getProfileController = async (req, res, next) => {
  try {
    const profile = await getProfile(req.params.username);
    return successResponse(res, 'Profile fetched successfully', profile);
  } catch (error) {
    return next(error);
  }
};

export const getProfileLanguagesController = async (req, res, next) => {
  try {
    const languages = await getProfileLanguages(req.params.username);
    return successResponse(res, 'Profile languages fetched successfully', languages);
  } catch (error) {
    return next(error);
  }
};

export const getTopRepositoriesController = async (req, res, next) => {
  try {
    const topRepositories = await getTopRepositories(req.params.username);
    return successResponse(res, 'Top repositories fetched successfully', topRepositories);
  } catch (error) {
    return next(error);
  }
};

export const getProfileRecommendationsController = async (req, res, next) => {
  try {
    const recommendations = await getProfileRecommendations(req.params.username);
    return successResponse(res, 'Profile recommendations fetched successfully', recommendations);
  } catch (error) {
    return next(error);
  }
};

export const getProfileReportController = async (req, res, next) => {
  try {
    const report = await getProfileReport(req.params.username);
    return successResponse(res, 'Profile report generated successfully', report);
  } catch (error) {
    return next(error);
  }
};

export const deleteProfileController = async (req, res, next) => {
  try {
    const result = await deleteProfile(req.params.username);
    return successResponse(res, 'Profile deleted successfully', result);
  } catch (error) {
    return next(error);
  }
};

export const compareProfilesController = async (req, res, next) => {
  try {
    const result = await compareProfiles(req.body.user1, req.body.user2);
    return successResponse(res, 'Profiles compared successfully', result);
  } catch (error) {
    return next(error);
  }
};

export const leaderboardController = async (req, res, next) => {
  try {
    const leaderboard = await getLeaderboardData(req.query);
    return successResponse(res, 'Leaderboard fetched successfully', leaderboard);
  } catch (error) {
    return next(error);
  }
};

export const statsController = async (req, res, next) => {
  try {
    const stats = await getStats();
    return successResponse(res, 'Platform statistics fetched successfully', stats);
  } catch (error) {
    return next(error);
  }
};

export const searchController = async (req, res, next) => {
  try {
    const profiles = await searchStoredProfiles(req.query);
    return listResponse(res, profiles);
  } catch (error) {
    return next(error);
  }
};
