const MS_IN_DAY = 1000 * 60 * 60 * 24;

const getTotalStars = (repositories) => {
  return repositories.reduce((total, repo) => total + Number(repo.stargazers_count || 0), 0);
};

const getTotalForks = (repositories) => {
  return repositories.reduce((total, repo) => total + Number(repo.forks_count || 0), 0);
};

const getMostUsedLanguage = (repositories) => {
  const languageCount = {};

  repositories.forEach((repo) => {
    if (!repo.language) {
      return;
    }

    languageCount[repo.language] = (languageCount[repo.language] || 0) + 1;
  });

  let mostUsedLanguage = 'Unknown';
  let highestCount = 0;

  Object.entries(languageCount).forEach(([language, count]) => {
    if (count > highestCount) {
      mostUsedLanguage = language;
      highestCount = count;
    }
  });

  return mostUsedLanguage;
};

const getLanguageDistribution = (repositories) => {
  const languageCount = {};

  repositories.forEach((repo) => {
    if (!repo.language) {
      return;
    }

    languageCount[repo.language] = (languageCount[repo.language] || 0) + 1;
  });

  return languageCount;
};

const getAccountAgeDays = (createdAt) => {
  const createdDate = new Date(createdAt);
  const today = new Date();

  return Math.max(0, Math.floor((today - createdDate) / MS_IN_DAY));
};

const getRepositoryActivity = (repositories) => {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  let active = 0;

  repositories.forEach((repo) => {
    if (new Date(repo.updated_at) >= ninetyDaysAgo) {
      active += 1;
    }
  });

  return {
    active,
    inactive: repositories.length - active
  };
};

const getDeveloperLevel = (repoCount, followers) => {
  if (repoCount > 100 && followers > 1000) {
    return 'Expert';
  }

  if (repoCount >= 31 && followers >= 201) {
    return 'Advanced';
  }

  if (repoCount >= 10 && followers >= 50) {
    return 'Intermediate';
  }

  return 'Beginner';
};

const getRepoScore = (repoCount) => {
  if (repoCount <= 10) {
    return 10;
  }

  if (repoCount <= 30) {
    return 20;
  }

  return 30;
};

const getFollowerScore = (followers) => {
  if (followers <= 50) {
    return 10;
  }

  if (followers <= 200) {
    return 20;
  }

  return 30;
};

const getStarScore = (stars) => {
  if (stars <= 100) {
    return 10;
  }

  if (stars <= 500) {
    return 20;
  }

  return 30;
};

const hasRecentActivity = (repositories) => {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  return repositories.some((repo) => new Date(repo.updated_at) >= ninetyDaysAgo);
};

const scoreByLimit = (value, ranges) => {
  for (const range of ranges) {
    if (value <= range.max) {
      return range.score;
    }
  }

  return ranges[ranges.length - 1].score;
};

const getProfileScore = (profile, repositories, totalStars) => {
  const repoScore = getRepoScore(profile.public_repos || 0);
  const followerScore = getFollowerScore(profile.followers || 0);
  const starScore = getStarScore(totalStars);
  const activityScore = hasRecentActivity(repositories) ? 10 : 0;

  return repoScore + followerScore + starScore + activityScore;
};

const getInfluenceScore = (profile, repositories, totalStars, totalForks) => {
  const activity = getRepositoryActivity(repositories);
  const followersScore = scoreByLimit(profile.followers || 0, [
    { max: 50, score: 10 },
    { max: 200, score: 20 },
    { max: 1000, score: 25 },
    { max: Number.MAX_SAFE_INTEGER, score: 30 }
  ]);
  const starsScore = scoreByLimit(totalStars, [
    { max: 100, score: 10 },
    { max: 500, score: 20 },
    { max: 2000, score: 25 },
    { max: Number.MAX_SAFE_INTEGER, score: 30 }
  ]);
  const forksScore = scoreByLimit(totalForks, [
    { max: 50, score: 5 },
    { max: 250, score: 12 },
    { max: 1000, score: 17 },
    { max: Number.MAX_SAFE_INTEGER, score: 20 }
  ]);
  const activityScore = repositories.length > 0
    ? Math.min(20, Math.round((activity.active / repositories.length) * 20))
    : 0;

  return Math.min(100, followersScore + starsScore + forksScore + activityScore);
};

const getTopRepositories = (repositories) => {
  const emptyRepo = null;

  if (repositories.length === 0) {
    return {
      mostStarred: emptyRepo,
      mostForked: emptyRepo
    };
  }

  const mostStarred = repositories.reduce((topRepo, repo) => {
    return (repo.stargazers_count || 0) > (topRepo.stargazers_count || 0) ? repo : topRepo;
  }, repositories[0]);

  const mostForked = repositories.reduce((topRepo, repo) => {
    return (repo.forks_count || 0) > (topRepo.forks_count || 0) ? repo : topRepo;
  }, repositories[0]);

  const cleanRepo = (repo) => ({
    name: repo.name,
    url: repo.html_url,
    language: repo.language || 'Unknown',
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    watchers: repo.watchers_count || 0,
    openIssues: repo.open_issues_count || 0
  });

  return {
    mostStarred: cleanRepo(mostStarred),
    mostForked: cleanRepo(mostForked)
  };
};

const getHealthReport = (profile, repositories, totalStars, activity, languageDistribution) => {
  const strengths = [];
  const weaknesses = [];
  const languageCount = Object.keys(languageDistribution).length;

  if (activity.active >= activity.inactive) {
    strengths.push('High repository activity');
  } else {
    weaknesses.push('Low recent repository activity');
  }

  if ((profile.followers || 0) >= 50) {
    strengths.push('Strong community engagement');
  } else {
    weaknesses.push('Low follower count');
  }

  if (totalStars >= 100) {
    strengths.push('Good open-source impact');
  } else {
    weaknesses.push('Low star count');
  }

  if (languageCount >= 3) {
    strengths.push('Good language diversity');
  } else {
    weaknesses.push('Limited language diversity');
  }

  if (repositories.length >= 10) {
    strengths.push('Healthy repository portfolio');
  } else {
    weaknesses.push('Small public repository portfolio');
  }

  return {
    strengths,
    weaknesses
  };
};

const getRepositoryQualityScore = (repo) => {
  let score = 0;
  const updatedAt = new Date(repo.updated_at);
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  score += Math.min(25, Number(repo.stargazers_count || 0) * 5);
  score += Math.min(20, Number(repo.forks_count || 0) * 5);
  score += Math.min(15, Number(repo.watchers_count || 0) * 3);

  if (updatedAt >= ninetyDaysAgo) {
    score += 20;
  }

  if (!repo.fork) {
    score += 10;
  }

  if ((repo.open_issues_count || 0) === 0) {
    score += 10;
  } else if ((repo.open_issues_count || 0) <= 5) {
    score += 5;
  }

  return Math.min(100, score);
};

export const buildRepositoryInsights = (repositories) => {
  return repositories.map((repo) => ({
    repo_name: repo.name,
    language: repo.language || 'Unknown',
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    watchers: repo.watchers_count || 0,
    open_issues: repo.open_issues_count || 0,
    is_fork: Boolean(repo.fork),
    quality_score: getRepositoryQualityScore(repo),
    created_at: repo.created_at ? new Date(repo.created_at) : null,
    updated_at: repo.updated_at ? new Date(repo.updated_at) : null
  }));
};

export const analyzeGitHubProfile = (profile, repositories) => {
  const totalStars = getTotalStars(repositories);
  const totalForks = getTotalForks(repositories);
  const totalRepositories = repositories.length;
  const activity = getRepositoryActivity(repositories);
  const languageDistribution = getLanguageDistribution(repositories);

  return {
    username: profile.login,
    github_id: profile.id,
    name: profile.name,
    bio: profile.bio,
    company: profile.company,
    location: profile.location,
    public_repos: profile.public_repos || 0,
    followers: profile.followers || 0,
    following: profile.following || 0,
    account_age_days: getAccountAgeDays(profile.created_at),
    total_stars: totalStars,
    total_forks: totalForks,
    average_stars: totalRepositories ? Number((totalStars / totalRepositories).toFixed(2)) : 0,
    average_forks: totalRepositories ? Number((totalForks / totalRepositories).toFixed(2)) : 0,
    most_used_language: getMostUsedLanguage(repositories),
    active_repositories: activity.active,
    inactive_repositories: activity.inactive,
    developer_level: getDeveloperLevel(profile.public_repos || totalRepositories, profile.followers || 0),
    influence_score: getInfluenceScore(profile, repositories, totalStars, totalForks),
    profile_score: getProfileScore(profile, repositories, totalStars),
    health_report: getHealthReport(profile, repositories, totalStars, activity, languageDistribution),
    top_repositories: getTopRepositories(repositories),
    language_distribution: languageDistribution,
    avatar_url: profile.avatar_url,
    profile_url: profile.html_url,
    analyzed_at: new Date()
  };
};
