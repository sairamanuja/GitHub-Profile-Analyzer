import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'github_user',
  password: process.env.DB_PASSWORD || 'github_password',
  database: process.env.DB_NAME || 'github_analytics',
  multipleStatements: false
};

const profileColumns = [
  ['average_stars', 'DECIMAL(10,2) NOT NULL DEFAULT 0'],
  ['average_forks', 'DECIMAL(10,2) NOT NULL DEFAULT 0'],
  ['active_repositories', 'INT UNSIGNED NOT NULL DEFAULT 0'],
  ['inactive_repositories', 'INT UNSIGNED NOT NULL DEFAULT 0'],
  ['developer_level', "VARCHAR(50) NOT NULL DEFAULT 'Beginner'"],
  ['influence_score', 'TINYINT UNSIGNED NOT NULL DEFAULT 0'],
  ['health_report', 'JSON NULL'],
  ['top_repositories', 'JSON NULL'],
  ['language_distribution', 'JSON NULL']
];

const repositoryColumns = [
  ['quality_score', 'TINYINT UNSIGNED NOT NULL DEFAULT 0']
];

const createProfilesTable = `
  CREATE TABLE IF NOT EXISTS github_profiles (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL,
    github_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(255) NULL,
    bio TEXT NULL,
    company VARCHAR(255) NULL,
    location VARCHAR(255) NULL,
    avatar_url VARCHAR(500) NULL,
    profile_url VARCHAR(500) NULL,
    followers INT UNSIGNED NOT NULL DEFAULT 0,
    following INT UNSIGNED NOT NULL DEFAULT 0,
    public_repos INT UNSIGNED NOT NULL DEFAULT 0,
    account_age_days INT UNSIGNED NOT NULL DEFAULT 0,
    total_stars INT UNSIGNED NOT NULL DEFAULT 0,
    total_forks INT UNSIGNED NOT NULL DEFAULT 0,
    average_stars DECIMAL(10,2) NOT NULL DEFAULT 0,
    average_forks DECIMAL(10,2) NOT NULL DEFAULT 0,
    most_used_language VARCHAR(100) NOT NULL DEFAULT 'Unknown',
    active_repositories INT UNSIGNED NOT NULL DEFAULT 0,
    inactive_repositories INT UNSIGNED NOT NULL DEFAULT 0,
    developer_level VARCHAR(50) NOT NULL DEFAULT 'Beginner',
    influence_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
    profile_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
    health_report JSON NULL,
    top_repositories JSON NULL,
    language_distribution JSON NULL,
    analyzed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_username (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const createRepositoriesTable = `
  CREATE TABLE IF NOT EXISTS repository_insights (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    profile_id INT UNSIGNED NOT NULL,
    repo_name VARCHAR(255) NOT NULL,
    language VARCHAR(100) NOT NULL DEFAULT 'Unknown',
    stars INT UNSIGNED NOT NULL DEFAULT 0,
    forks INT UNSIGNED NOT NULL DEFAULT 0,
    watchers INT UNSIGNED NOT NULL DEFAULT 0,
    open_issues INT UNSIGNED NOT NULL DEFAULT 0,
    is_fork BOOLEAN NOT NULL DEFAULT FALSE,
    quality_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    PRIMARY KEY (id),
    KEY index_profile_id (profile_id),
    KEY index_language (language),
    CONSTRAINT fk_repository_profile
      FOREIGN KEY (profile_id)
      REFERENCES github_profiles(id)
      ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const columnExists = async (connection, tableName, columnName) => {
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );

  return rows[0].total > 0;
};

const addMissingProfileColumns = async (connection) => {
  for (const [columnName, definition] of profileColumns) {
    const exists = await columnExists(connection, 'github_profiles', columnName);

    if (!exists) {
      await connection.execute(`ALTER TABLE github_profiles ADD COLUMN ${columnName} ${definition}`);
      console.log(`Added column: ${columnName}`);
    }
  }
};

const addMissingRepositoryColumns = async (connection) => {
  for (const [columnName, definition] of repositoryColumns) {
    const exists = await columnExists(connection, 'repository_insights', columnName);

    if (!exists) {
      await connection.execute(`ALTER TABLE repository_insights ADD COLUMN ${columnName} ${definition}`);
      console.log(`Added repository column: ${columnName}`);
    }
  }
};

try {
  const connection = await mysql.createConnection(config);

  await connection.execute(createProfilesTable);
  await addMissingProfileColumns(connection);
  await connection.execute(createRepositoriesTable);
  await addMissingRepositoryColumns(connection);
  await connection.end();

  console.log('Database migration completed.');
} catch (error) {
  console.error('Database migration failed.');
  console.error(error.message);
  process.exit(1);
}
