# Mini-Twitter API Reference

Base URL: `http://localhost:3000`

## Users

### `POST /users`

Creates a user. Body: `{ "username": "mina", "name": "Mina" }`.

### `GET /users/:id`

Returns one user.

### `POST /users/:id/follow`

The user in `x-user-id` follows `:id`.

### `DELETE /users/:id/follow`

Removes the follow relationship.

### `GET /users/:id/feed`

Returns posts written by the user and users they follow.

## Posts

### `POST /posts`

Creates a post and returns HTTP `201`.

```json
{ "title": "My first post", "content": "Hello from Node.js", "authorId": 1 }
```

`authorId` is optional to remain compatible with the lecture example.

### `GET /posts`

Returns all posts. Optional filter: `GET /posts?authorId=1`.

### `GET /posts/:id`

Returns one post.

### `PUT /posts/:id`

Updates a post. The request must include the author ID in `authorId` and a new `title` and `content`.

### `DELETE /posts/:id`

Deletes a post. Send the author ID in `x-user-id` or `userId`. Returns HTTP `204`.

## Engagement

### `POST /posts/:id/like`

Likes a post for the user in `x-user-id`.

### `DELETE /posts/:id/like`

Removes the current user’s like.

### `GET /posts/:id/comments`

Returns all comments for a post.

### `POST /posts/:id/comments`

Adds a comment for the user in `x-user-id`. Body: `{ "content": "Nice post!" }`.
