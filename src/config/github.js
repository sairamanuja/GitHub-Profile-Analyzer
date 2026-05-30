import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28'
};

if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const githubClient = axios.create({
  baseURL: 'https://api.github.com',
  timeout: Number(process.env.GITHUB_API_TIMEOUT) || 10000,
  headers
});

export default githubClient;
