import githubClient from '../config/github.js';

const makeGitHubError = (error) => {
  if (error.response?.status === 404) {
    const notFoundError = new Error('GitHub user not found');
    notFoundError.statusCode = 404;
    notFoundError.isOperational = true;
    return notFoundError;
  }

  const statusCode = error.response?.status || 502;
  const apiError = new Error('GitHub API request failed');
  apiError.statusCode = statusCode === 401 ? 502 : statusCode;
  apiError.isOperational = true;
  apiError.details = error.response?.data?.message;

  return apiError;
};

export const fetchGitHubProfile = async (username) => {
  try {
    const response = await githubClient.get(`/users/${encodeURIComponent(username)}`);
    return response.data;
  } catch (error) {
    throw makeGitHubError(error);
  }
};

export const fetchGitHubRepositories = async (username) => {
  const repositories = [];
  const perPage = 100;
  let page = 1;

  try {
    while (true) {
      const response = await githubClient.get(`/users/${encodeURIComponent(username)}/repos`, {
        params: {
          per_page: perPage,
          page,
          sort: 'updated',
          direction: 'desc'
        }
      });

      repositories.push(...response.data);

      if (response.data.length < perPage) {
        break;
      }

      page += 1;
    }

    return repositories;
  } catch (error) {
    throw makeGitHubError(error);
  }
};
