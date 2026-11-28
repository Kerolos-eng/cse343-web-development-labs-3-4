# CSE343 Web Development — Lab 8

## Mini-Twitter REST API with Node.js and Express

This project implements the Lab 8 task: the remaining REST API endpoints for the Mini-Twitter project using JavaScript arrays and objects as in-memory storage.

## Run the project

```bash
npm install
npm start
```

The server runs on `http://localhost:3000` by default. Use another port with `PORT=4000 npm start`.

Run the included smoke tests in another terminal:

```bash
npm test
```

## Main implementation points

- Node.js with Express.
- `express.json()` middleware parses JSON request bodies.
- Users, posts, likes, comments, and following relationships are stored in arrays.
- IDs are generated in memory.
- HTTP status codes are used for creation, validation errors, missing resources, authorization errors, and successful deletion.
- The project follows the lecture’s `POST /posts` shape: `{ "title": "...", "content": "..." }`. An optional `authorId` can be supplied to associate a post with a user.

## Authentication convention

This educational API does not implement passwords or sessions. For operations that need a logged-in user, send the user ID in the `x-user-id` header, for example:

```bash
-H 'x-user-id: 1'
```

## Files

- `server.js` — Express server and all REST endpoints.
- `package.json` — project metadata and scripts.
- `API.md` — endpoint reference with request examples.
- `test.sh` — curl-based smoke test script.
