# GitHub Developer Analytics Platform

GitHub Developer Analytics Platform is a backend service that analyzes public GitHub developer profiles, stores useful insights in MySQL, and exposes APIs for profile analytics, repository insights, comparison, search, leaderboard, recommendations, and JSON report export.

This project is built for the assignment requirement of using Node.js, Express.js, MySQL, and the GitHub Public API. It goes beyond simple CRUD by calculating custom developer metrics and storing repository-level analysis.

## Highlights

- Analyze any public GitHub user by username
- Fetch profile data and all public repositories from the GitHub API
- Store profile analytics in MySQL
- Store every analyzed repository in a separate insights table
- Calculate total stars, total forks, average stars, average forks, most used language, account age, activity, developer level, influence score, and profile score
- Score repository quality using stars, forks, watchers, issues, recent activity, and fork status
- Generate developer recommendations
- Export a complete JSON profile report
- Compare two developers and return a winner
- Provide leaderboard, platform statistics, pagination, sorting, and search
- Uses clean MVC structure with service and repository layers

## Tech Stack

- Node.js
- Express.js
- MySQL
- Axios
- dotenv
- mysql2
- express-validator
- nodemon

## Project Structure

```txt
.
├── database/
│   ├── railway-schema.sql
│   └── schema.sql
├── scripts/
│   ├── check-db.js
│   └── migrate-db.js
├── src/
│   ├── config/
│   │   ├── db.js
│   │   └── github.js
│   ├── controllers/
│   │   └── profile.controller.js
│   ├── middlewares/
│   │   ├── error.middleware.js
│   │   └── validation.middleware.js
│   ├── repositories/
│   │   └── profile.repository.js
│   ├── routes/
│   │   └── profile.routes.js
│   ├── services/
│   │   ├── analysis.service.js
│   │   ├── github.service.js
│   │   └── profile.service.js
│   ├── utils/
│   │   └── response.js
│   ├── validators/
│   │   └── profile.validator.js
│   ├── app.js
│   └── server.js
├── .env.example
├── package.json
├── postman_collection.json
└── README.md
```

## Setup

Install dependencies:

```bash
npm install
```

Create an environment file:

```bash
cp .env.example .env
```

Update `.env` with your database values:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=github_user
DB_PASSWORD=github_password
DB_NAME=github_analytics
DB_CONNECTION_LIMIT=10

GITHUB_TOKEN=
GITHUB_API_TIMEOUT=10000
```

`GITHUB_TOKEN` is optional. Add it if you want higher GitHub API rate limits.

## Database Setup

### Local MySQL

If you have sudo access:

```bash
sudo mysql < database/schema.sql
```

Then check the connection:

```bash
npm run db:check
```

### Railway MySQL or Existing MySQL Database

If the database already exists, use the migration script:

```bash
npm run db:migrate
npm run db:check
```

`database/railway-schema.sql` is included for Railway-style hosted MySQL databases where the database is already created.

## Run

Development:

```bash
npm run dev
```

Production:

```bash
npm start
```

Health check:

```bash
curl http://localhost:3000/health
```

## API Base URL

```txt
http://localhost:3000/api
```

## API Endpoints

### Profile APIs

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/profiles/:username/analyze` | Fetch GitHub data, analyze it, and store results |
| `PUT` | `/api/profiles/:username/reanalyze` | Refresh stored analysis with latest GitHub data |
| `GET` | `/api/profiles` | Get analyzed profiles with pagination, sorting, and search |
| `GET` | `/api/profiles/:username` | Get full profile analytics with repositories |
| `GET` | `/api/profiles/:username/languages` | Get language distribution |
| `GET` | `/api/profiles/:username/top-repositories` | Get most starred and most forked repositories |
| `GET` | `/api/profiles/:username/recommendations` | Get improvement recommendations |
| `GET` | `/api/profiles/:username/report` | Export full JSON profile report |
| `DELETE` | `/api/profiles/:username` | Delete stored profile and repository insights |

### Analytics APIs

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/compare` | Compare two GitHub developers |
| `GET` | `/api/leaderboard` | Get top developers by followers, stars, influence score, and profile score |
| `GET` | `/api/stats` | Get platform-level statistics |
| `GET` | `/api/search` | Search stored profiles by username, language, or developer level |

## Query Parameters

### Get Profiles

```txt
GET /api/profiles?page=1&limit=10&sort=followers&search=sai
```

Supported `sort` values:

```txt
analyzed_at
followers
public_repos
total_stars
influence_score
profile_score
```

### Search

```txt
GET /api/search?username=sai
GET /api/search?language=JavaScript
GET /api/search?developerLevel=Beginner
```

Supported developer levels:

```txt
Beginner
Intermediate
Advanced
Expert
```

## Example Requests

Analyze a profile:

```bash
curl -X POST http://localhost:3000/api/profiles/sairamanuja/analyze
```

Reanalyze a profile:

```bash
curl -X PUT http://localhost:3000/api/profiles/sairamanuja/reanalyze
```

Get all profiles:

```bash
curl "http://localhost:3000/api/profiles?page=1&limit=5&sort=followers&search=sai"
```

Get recommendations:

```bash
curl http://localhost:3000/api/profiles/sairamanuja/recommendations
```

Export report:

```bash
curl http://localhost:3000/api/profiles/sairamanuja/report
```

Compare two developers:

```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"user1":"sairamanuja","user2":"octocat"}'
```

Get stats:

```bash
curl http://localhost:3000/api/stats
```

## Example Responses

### Success

```json
{
  "success": true,
  "message": "Profile analyzed successfully",
  "data": {
    "username": "sairamanuja",
    "public_repos": 54,
    "followers": 4,
    "total_stars": 1,
    "total_forks": 3,
    "most_used_language": "JavaScript",
    "developer_level": "Beginner",
    "influence_score": 29,
    "profile_score": 60
  }
}
```

### Recommendations

```json
{
  "success": true,
  "message": "Profile recommendations fetched successfully",
  "data": {
    "username": "sairamanuja",
    "recommendations": [
      {
        "title": "Improve consistency by updating inactive repositories",
        "reason": "44 repositories have not been updated recently.",
        "priority": "high"
      }
    ]
  }
}
```

### Validation Error

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "username",
      "message": "Username can only contain letters, numbers, and hyphens, and cannot start or end with a hyphen"
    }
  ]
}
```

## Analytics Logic

### Developer Level

- `Beginner`: lower repository and follower count
- `Intermediate`: moderate repositories and followers
- `Advanced`: strong repositories and followers
- `Expert`: very high repositories and followers

### Influence Score

Calculated from:

- followers
- total stars
- total forks
- recent activity

Maximum score: `100`

### Profile Score

Calculated from:

- repositories
- followers
- stars
- activity

Maximum score: `100`

### Repository Quality Score

Each repository is scored using:

- stars
- forks
- watchers
- open issues
- recent update activity
- whether it is an original repo or a fork

Maximum score: `100`

## Database Tables

### `github_profiles`

Stores profile-level analytics:

- profile identity
- follower and repository counts
- total and average stars/forks
- language distribution
- active and inactive repository counts
- developer level
- influence score
- profile score
- health report
- top repositories

### `repository_insights`

Stores each analyzed repository:

- repository name
- language
- stars
- forks
- watchers
- open issues
- fork status
- quality score
- created and updated dates

## Postman Collection

Import this file into Postman:

```txt
postman_collection.json
```

The collection uses:

```txt
baseUrl = http://localhost:3000
username = sairamanuja
```

## Useful Scripts

```bash
npm run db:migrate
npm run db:check
npm run dev
npm start
```

## Submission Checklist

- GitHub repository link
- Live deployed API URL
- README with setup instructions
- Database schema/export
- Postman collection

## Security Notes

- Do not commit `.env`
- Rotate any database password or GitHub token that was shared publicly
- Use environment variables for deployment secrets
