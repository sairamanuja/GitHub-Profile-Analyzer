import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'github_user',
  password: process.env.DB_PASSWORD || 'github_password',
  database: process.env.DB_NAME || 'github_analytics'
};

try {
  const connection = await mysql.createConnection(config);
  const [rows] = await connection.execute('SELECT COUNT(*) AS total FROM github_profiles');
  const [repoRows] = await connection.execute('SELECT COUNT(*) AS total FROM repository_insights');
  await connection.end();

  console.log('MySQL connection successful.');
  console.log(`github_profiles rows: ${rows[0].total}`);
  console.log(`repository_insights rows: ${repoRows[0].total}`);
} catch (error) {
  console.error('MySQL connection failed.');
  console.error(error.message);
  console.error('');
  console.error('Check that the database exists and the .env credentials are correct.');
  process.exit(1);
}
