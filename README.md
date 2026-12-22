# Task Manager REST API
live demo:https://task-manager-rest-api-sizl.onrender.com

REST API for personal task management, built with Node.js, Express, MongoDB and Mongoose.

## Features
- Registration and login with JWT authentication and bcrypt password hashing
- Task CRUD with per-user data isolation
- Search, status filtering, sorting and pagination
- Schema validation, centralized error handling, MVC structure (JSON responses serve as the views)

## Setup
Requires Node.js 20+ and MongoDB (local or Atlas).

    npm install
    cp .env.example .env    # then set JWT_SECRET
    npm run dev

## Endpoints
Task routes and `/api/auth/me` need the header `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| GET | /api/health | Health check |
| POST | /api/auth/register | `{ name, email, password }` |
| POST | /api/auth/login | `{ email, password }` |
| GET | /api/auth/me | Current user |
| POST | /api/tasks | Create: `{ title, description?, status?, dueDate? }` |
| GET | /api/tasks | List |
| GET | /api/tasks/:id | Read one |
| PUT | /api/tasks/:id | Update the fields sent |
| DELETE | /api/tasks/:id | Delete |

### List parameters
- `search`: matches title or description, case-insensitive
- `status`: `pending`, `in-progress` or `completed`
- `sort`: `createdAt`, `updatedAt`, `dueDate`, `title` or `status`; prefix `-` for descending (default `-createdAt`)
- `page` (default 1), `limit` (default 10, max 100)

## Testing
`npm test` runs an end-to-end test against a local `task_manager_test` database, which it drops first.
Set `TEST_MONGO_URI` to use another one (never a database you want to keep).

For manual testing, import `postman/collection.json` into Postman. Run Register first; it saves the token.
# Front End
plain HTML ,CSS and JAvascript: index.html for login and register ,tasks.html for tasks. run the backend, then open index.html with go live extension.
