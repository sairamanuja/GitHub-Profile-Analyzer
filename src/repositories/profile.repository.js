import pool from '../config/db.js';

const makeDatabaseError = (error) => {
  const databaseError = new Error('Database operation failed');
  databaseError.statusCode = 500;
  databaseError.isOperational = true;

  if (process.env.NODE_ENV === 'development') {
    databaseError.details = error.message;
  }

  return databaseError;
};

const jsonValue = (value) => {
  return JSON.stringify(value || {});
};

const readJson = (value, fallback) => {
  if (!value) {
    return fallback;
  }

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const cleanProfile = (profile) => {
  if (!profile) {
    return null;
  }

  return {
    ...profile,
    average_stars: Number(profile.average_stars || 0),
    average_forks: Number(profile.average_forks || 0),
    health_report: readJson(profile.health_report, { strengths: [], weaknesses: [] }),
    top_repositories: readJson(profile.top_repositories, { mostStarred: null, mostForked: null }),
    language_distribution: readJson(profile.language_distribution, {})
  };
};

const allowedSortColumns = {
  analyzed_at: 'analyzed_at',
  followers: 'followers',
  public_repos: 'public_repos',
  total_stars: 'total_stars',
  influence_score: 'influence_score',
  profile_score: 'profile_score'
};

export const createProfile = async (profileData) => {
  const connection = await pool.getConnection();

  const profileQuery = `
    INSERT INTO github_profiles (
      username,
      github_id,
      name,
      bio,
      company,
      location,
      public_repos,
      followers,
      following,
      account_age_days,
      total_stars,
      total_forks,
      average_stars,
      average_forks,
      most_used_language,
      active_repositories,
      inactive_repositories,
      developer_level,
      influence_score,
      profile_score,
      health_report,
      top_repositories,
      language_distribution,
      avatar_url,
      profile_url,
      analyzed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      github_id = VALUES(github_id),
      name = VALUES(name),
      bio = VALUES(bio),
      company = VALUES(company),
      location = VALUES(location),
      public_repos = VALUES(public_repos),
      followers = VALUES(followers),
      following = VALUES(following),
      account_age_days = VALUES(account_age_days),
      total_stars = VALUES(total_stars),
      total_forks = VALUES(total_forks),
      average_stars = VALUES(average_stars),
      average_forks = VALUES(average_forks),
      most_used_language = VALUES(most_used_language),
      active_repositories = VALUES(active_repositories),
      inactive_repositories = VALUES(inactive_repositories),
      developer_level = VALUES(developer_level),
      influence_score = VALUES(influence_score),
      profile_score = VALUES(profile_score),
      health_report = VALUES(health_report),
      top_repositories = VALUES(top_repositories),
      language_distribution = VALUES(language_distribution),
      avatar_url = VALUES(avatar_url),
      profile_url = VALUES(profile_url),
      analyzed_at = VALUES(analyzed_at)
  `;

  const values = [
    profileData.username,
    profileData.github_id,
    profileData.name,
    profileData.bio,
    profileData.company,
    profileData.location,
    profileData.public_repos,
    profileData.followers,
    profileData.following,
    profileData.account_age_days,
    profileData.total_stars,
    profileData.total_forks,
    profileData.average_stars,
    profileData.average_forks,
    profileData.most_used_language,
    profileData.active_repositories,
    profileData.inactive_repositories,
    profileData.developer_level,
    profileData.influence_score,
    profileData.profile_score,
    jsonValue(profileData.health_report),
    jsonValue(profileData.top_repositories),
    jsonValue(profileData.language_distribution),
    profileData.avatar_url,
    profileData.profile_url,
    profileData.analyzed_at
  ];

  try {
    await connection.beginTransaction();
    await connection.execute(profileQuery, values);

    const [profileRows] = await connection.execute(
      'SELECT * FROM github_profiles WHERE LOWER(username) = LOWER(?) LIMIT 1',
      [profileData.username]
    );

    await connection.commit();
    return cleanProfile(profileRows[0]);
  } catch (error) {
    await connection.rollback();
    throw makeDatabaseError(error);
  } finally {
    connection.release();
  }
};

export const replaceRepositoryInsights = async (profileId, repositories) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM repository_insights WHERE profile_id = ?', [profileId]);

    if (repositories.length > 0) {
      const values = repositories.map((repo) => [
        profileId,
        repo.repo_name,
        repo.language,
        repo.stars,
        repo.forks,
        repo.watchers,
        repo.open_issues,
        repo.is_fork,
        repo.quality_score,
        repo.created_at,
        repo.updated_at
      ]);

      await connection.query(
        `INSERT INTO repository_insights (
          profile_id,
          repo_name,
          language,
          stars,
          forks,
          watchers,
          open_issues,
          is_fork,
          quality_score,
          created_at,
          updated_at
        ) VALUES ?`,
        [values]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw makeDatabaseError(error);
  } finally {
    connection.release();
  }
};

export const findByUsername = async (username) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM github_profiles WHERE LOWER(username) = LOWER(?) LIMIT 1',
      [username]
    );

    return cleanProfile(rows[0]);
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const findProfileWithRepositories = async (username) => {
  try {
    const profile = await findByUsername(username);

    if (!profile) {
      return null;
    }

    const repositories = await findRepositoriesByProfileId(profile.id);

    return {
      ...profile,
      repositories
    };
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const findRepositoriesByProfileId = async (profileId) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM repository_insights WHERE profile_id = ? ORDER BY stars DESC, forks DESC',
      [profileId]
    );

    return rows;
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const findAll = async ({ page = 1, limit = 10, sort = 'analyzed_at', search = '' } = {}) => {
  const cleanLimit = Number(limit);
  const offset = (Number(page) - 1) * cleanLimit;
  const sortColumn = allowedSortColumns[sort] || 'analyzed_at';
  const searchText = `%${search}%`;

  try {
    const [rows] = await pool.execute(
      `SELECT *
       FROM github_profiles
       WHERE username LIKE ? OR name LIKE ? OR most_used_language LIKE ?
       ORDER BY ${sortColumn} DESC
       LIMIT ${cleanLimit} OFFSET ${offset}`,
      [searchText, searchText, searchText]
    );

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM github_profiles
       WHERE username LIKE ? OR name LIKE ? OR most_used_language LIKE ?`,
      [searchText, searchText, searchText]
    );

    return {
      data: rows.map(cleanProfile),
      pagination: {
        page,
        limit: cleanLimit,
        total: countRows[0].total,
        totalPages: Math.ceil(countRows[0].total / cleanLimit)
      }
    };
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const deleteByUsername = async (username) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM github_profiles WHERE LOWER(username) = LOWER(?)',
      [username]
    );

    return result.affectedRows > 0;
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const getLeaderboard = async (limit = 10) => {
  const cleanLimit = Number(limit);

  const leaderQuery = async (column) => {
    const [rows] = await pool.execute(
      `SELECT username, name, avatar_url, profile_url, followers, total_stars, influence_score, profile_score
       FROM github_profiles
       ORDER BY ${column} DESC
       LIMIT ${cleanLimit}`
    );

    return rows;
  };

  try {
    return {
      byFollowers: await leaderQuery('followers'),
      byStars: await leaderQuery('total_stars'),
      byInfluenceScore: await leaderQuery('influence_score'),
      byProfileScore: await leaderQuery('profile_score')
    };
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const getPlatformStats = async () => {
  try {
    const [summaryRows] = await pool.execute(`
      SELECT
        COUNT(*) AS profilesAnalyzed,
        COALESCE(AVG(followers), 0) AS averageFollowers,
        COALESCE(AVG(total_stars), 0) AS averageStars
      FROM github_profiles
    `);

    const [repoRows] = await pool.execute(
      'SELECT COUNT(*) AS totalRepositoriesTracked FROM repository_insights'
    );

    const [languageRows] = await pool.execute(`
      SELECT language, COUNT(*) AS total
      FROM repository_insights
      WHERE language IS NOT NULL AND language <> 'Unknown'
      GROUP BY language
      ORDER BY total DESC
      LIMIT 1
    `);

    const [activeRows] = await pool.execute(`
      SELECT username
      FROM github_profiles
      ORDER BY active_repositories DESC, profile_score DESC
      LIMIT 1
    `);

    return {
      profilesAnalyzed: summaryRows[0].profilesAnalyzed,
      totalRepositoriesTracked: repoRows[0].totalRepositoriesTracked,
      averageFollowers: Number(Number(summaryRows[0].averageFollowers).toFixed(2)),
      averageStars: Number(Number(summaryRows[0].averageStars).toFixed(2)),
      topLanguage: languageRows[0]?.language || '',
      mostActiveDeveloper: activeRows[0]?.username || ''
    };
  } catch (error) {
    throw makeDatabaseError(error);
  }
};

export const searchProfiles = async ({ username = '', language = '', developerLevel = '' }) => {
  const conditions = [];
  const values = [];

  if (username) {
    conditions.push('(p.username LIKE ? OR p.name LIKE ?)');
    values.push(`%${username}%`, `%${username}%`);
  }

  if (language) {
    conditions.push('EXISTS (SELECT 1 FROM repository_insights r WHERE r.profile_id = p.id AND r.language = ?)');
    values.push(language);
  }

  if (developerLevel) {
    conditions.push('p.developer_level = ?');
    values.push(developerLevel);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [rows] = await pool.execute(
      `SELECT p.*
       FROM github_profiles p
       ${whereClause}
       ORDER BY p.profile_score DESC, p.influence_score DESC`,
      values
    );

    return rows.map(cleanProfile);
  } catch (error) {
    throw makeDatabaseError(error);
  }
};
