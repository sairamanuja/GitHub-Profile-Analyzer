CREATE DATABASE IF NOT EXISTS github_analytics;

CREATE USER IF NOT EXISTS 'github_user'@'localhost' IDENTIFIED BY 'github_password';

GRANT ALL PRIVILEGES ON github_analytics.* TO 'github_user'@'localhost';

FLUSH PRIVILEGES;

USE github_analytics;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
