import { body, param, query } from 'express-validator';

const usernameRule = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,98}[a-zA-Z0-9])?$/;

export const usernameValidator = [
  param('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Username must be between 1 and 100 characters')
    .matches(usernameRule)
    .withMessage('Username can only contain letters, numbers, and hyphens, and cannot start or end with a hyphen')
];

export const compareValidator = [
  body('user1')
    .trim()
    .notEmpty()
    .withMessage('user1 is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('user1 must be between 1 and 100 characters')
    .matches(usernameRule)
    .withMessage('user1 must be a valid GitHub username'),
  body('user2')
    .trim()
    .notEmpty()
    .withMessage('user2 is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('user2 must be between 1 and 100 characters')
    .matches(usernameRule)
    .withMessage('user2 must be a valid GitHub username')
];

export const profileListValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive number'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50'),
  query('sort')
    .optional()
    .isIn(['analyzed_at', 'followers', 'public_repos', 'total_stars', 'influence_score', 'profile_score'])
    .withMessage('sort is not supported')
];

export const leaderboardValidator = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50')
];

export const searchValidator = [
  query('developerLevel')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced', 'Expert'])
    .withMessage('developerLevel must be Beginner, Intermediate, Advanced, or Expert')
];
