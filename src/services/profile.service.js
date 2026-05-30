import { analyzeGitHubProfile, buildRepositoryInsights } from './analysis.service.js';
import { fetchGitHubProfile, fetchGitHubRepositories } from './github.service.js';
import {
  createProfile,
  deleteByUsername,
  findAll,
  findByUsername,
  findProfileWithRepositories,
  getLeaderboard,
  getPlatformStats,
  replaceRepositoryInsights,
  searchProfiles
} from '../repositories/profile.repository.js';

const makeNotFoundError = (username) => {
  const error = new Error(`Profile "${username}" was not found`);
  error.statusCode = 404;
  error.isOperational = true;
  return error;
};

const getNumber = (value, fallback) => {
  const numberValue = Number(value);

  if (Number.isNaN(numberValue) || numberValue <= 0) {
    return fallback;
  }

  return numberValue;
};

export const analyzeProfile = async (username) => {
  const cleanUsername = username.trim();
  const githubProfile = await fetchGitHubProfile(cleanUsername);
  const repositories = await fetchGitHubRepositories(cleanUsername);
  const analyzedProfile = analyzeGitHubProfile(githubProfile, repositories);
  const storedProfile = await createProfile(analyzedProfile);

  await replaceRepositoryInsights(storedProfile.id, buildRepositoryInsights(repositories));

  return getProfile(cleanUsername);
};

export const reanalyzeProfile = async (username) => {
  return analyzeProfile(username);
};

export const getProfile = async (username) => {
  const profile = await findProfileWithRepositories(username.trim());

  if (!profile) {
    throw makeNotFoundError(username);
  }

  return profile;
};

export const getStoredProfile = async (username) => {
  const profile = await findByUsername(username.trim());

  if (!profile) {
    throw makeNotFoundError(username);
  }

  return profile;
};

export const getAllProfiles = async (query) => {
  return findAll({
    page: getNumber(query.page, 1),
    limit: Math.min(getNumber(query.limit, 10), 50),
    sort: query.sort || 'analyzed_at',
    search: query.search || ''
  });
};

export const getProfileLanguages = async (username) => {
  const profile = await getStoredProfile(username);

  return {
    username: profile.username,
    mostUsedLanguage: profile.most_used_language,
    languages: profile.language_distribution
  };
};

export const getTopRepositories = async (username) => {
  const profile = await getStoredProfile(username);

  return {
    username: profile.username,
    topRepositories: profile.top_repositories
  };
};

export const getProfileRecommendations = async (username) => {
  const profile = await getProfile(username);
  const recommendations = [];
  const languageCount = Object.keys(profile.language_distribution || {}).length;
  const lowQualityRepos = profile.repositories
    .filter((repo) => Number(repo.quality_score || 0) < 40)
    .slice(0, 5)
    .map((repo) => repo.repo_name);

  if (profile.inactive_repositories > profile.active_repositories) {
    recommendations.push({
      title: 'Improve consistency by updating inactive repositories',
      reason: `${profile.inactive_repositories} repositories have not been updated recently.`,
      priority: 'high'
    });
  }

  if (languageCount > 4) {
    recommendations.push({
      title: 'Focus on 2-3 main languages',
      reason: `Your repositories use ${languageCount} languages, which can make your profile look scattered.`,
      priority: 'medium'
    });
  }

  if (profile.followers < 50) {
    recommendations.push({
      title: 'Improve community visibility',
      reason: 'Share polished projects, write better READMEs, and contribute to other repositories.',
      priority: 'medium'
    });
  }

  if (profile.total_stars < 25) {
    recommendations.push({
      title: 'Add README files and demos to important repositories',
      reason: 'Clear documentation and screenshots make projects easier to understand and star.',
      priority: 'high'
    });
  }

  if (lowQualityRepos.length > 0) {
    recommendations.push({
      title: 'Improve low quality repositories',
      reason: `These repositories have low quality scores: ${lowQualityRepos.join(', ')}.`,
      priority: 'medium'
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: 'Keep the profile fresh',
      reason: 'Your profile looks healthy. Keep updating projects and improving documentation.',
      priority: 'low'
    });
  }

  return {
    username: profile.username,
    generatedAt: new Date(),
    recommendations
  };
};

export const getProfileReport = async (username) => {
  const profile = await getProfile(username);
  const repositories = profile.repositories.map((repo) => ({
    name: repo.repo_name,
    language: repo.language,
    stars: repo.stars,
    forks: repo.forks,
    watchers: repo.watchers,
    openIssues: repo.open_issues,
    isFork: Boolean(repo.is_fork),
    qualityScore: repo.quality_score,
    createdAt: repo.created_at,
    updatedAt: repo.updated_at
  }));

  return {
    reportTitle: `GitHub Developer Report - ${profile.username}`,
    generatedAt: new Date(),
    profile: {
      username: profile.username,
      name: profile.name,
      bio: profile.bio,
      company: profile.company,
      location: profile.location,
      avatarUrl: profile.avatar_url,
      profileUrl: profile.profile_url
    },
    summary: {
      followers: profile.followers,
      following: profile.following,
      publicRepos: profile.public_repos,
      accountAgeDays: profile.account_age_days,
      developerLevel: profile.developer_level,
      influenceScore: profile.influence_score,
      profileScore: profile.profile_score
    },
    repositoryAnalytics: {
      totalStars: profile.total_stars,
      totalForks: profile.total_forks,
      averageStars: profile.average_stars,
      averageForks: profile.average_forks,
      activeRepositories: profile.active_repositories,
      inactiveRepositories: profile.inactive_repositories,
      mostUsedLanguage: profile.most_used_language,
      languageDistribution: profile.language_distribution,
      topRepositories: profile.top_repositories
    },
    healthReport: profile.health_report,
    repositories
  };
};

export const deleteProfile = async (username) => {
  const deleted = await deleteByUsername(username.trim());

  if (!deleted) {
    throw makeNotFoundError(username);
  }

  return {
    username,
    deleted: true
  };
};

export const compareProfiles = async (user1, user2) => {
  const firstProfile = await findByUsername(user1.trim()) || await analyzeProfile(user1);
  const secondProfile = await findByUsername(user2.trim()) || await analyzeProfile(user2);

  const scores = [
    { key: 'followers', label: 'Followers' },
    { key: 'public_repos', label: 'Repositories' },
    { key: 'total_stars', label: 'Stars' },
    { key: 'total_forks', label: 'Forks' },
    { key: 'influence_score', label: 'Influence Score' },
    { key: 'profile_score', label: 'Profile Score' }
  ];

  let firstWins = 0;
  let secondWins = 0;

  const comparison = scores.map((item) => {
    const firstValue = Number(firstProfile[item.key] || 0);
    const secondValue = Number(secondProfile[item.key] || 0);
    let winner = 'tie';

    if (firstValue > secondValue) {
      firstWins += 1;
      winner = firstProfile.username;
    }

    if (secondValue > firstValue) {
      secondWins += 1;
      winner = secondProfile.username;
    }

    return {
      metric: item.label,
      [firstProfile.username]: firstValue,
      [secondProfile.username]: secondValue,
      winner
    };
  });

  let winner = 'tie';

  if (firstWins > secondWins) {
    winner = firstProfile.username;
  }

  if (secondWins > firstWins) {
    winner = secondProfile.username;
  }

  return {
    user1: firstProfile.username,
    user2: secondProfile.username,
    winner,
    comparison
  };
};

export const getLeaderboardData = async (query) => {
  return getLeaderboard(Math.min(getNumber(query.limit, 10), 50));
};

export const getStats = async () => {
  return getPlatformStats();
};

export const searchStoredProfiles = async (query) => {
  return searchProfiles({
    username: query.username || '',
    language: query.language || '',
    developerLevel: query.developerLevel || ''
  });
};
