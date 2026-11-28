const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// In-memory storage, as required by the lab.
const users = [];
const posts = [];
let nextUserId = 1;
let nextPostId = 1;
let nextCommentId = 1;

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function findUser(id) {
  return users.find((user) => user.id === id);
}

function findPost(id) {
  return posts.find((post) => post.id === id);
}

function publicUser(user) {
  if (!user) return null;
  return { id: user.id, username: user.username, name: user.name, following: user.following };
}

function publicPost(post) {
  return {
    ...post,
    author: publicUser(findUser(post.authorId)),
    likes: post.likes.length,
    comments: post.comments.length
  };
}

function requireUser(req, res) {
  const userId = parseId(req.header('x-user-id') || req.body.userId || req.query.userId);
  const user = userId && findUser(userId);
  if (!user) {
    res.status(401).json({ error: 'A valid user is required. Send x-user-id.' });
    return null;
  }
  return user;
}

function getPostId(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Post id must be a positive integer.' });
    return null;
  }
  const post = findPost(id);
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return null;
  }
  return post;
}

app.get('/', (req, res) => {
  res.json({ name: 'CSE343 Mini-Twitter API', version: '1.0.0', docs: '/api' });
});

app.get('/api', (req, res) => {
  res.json({
    message: 'Mini-Twitter REST API',
    endpoints: [
      'POST /users', 'GET /users/:id', 'POST /users/:id/follow', 'DELETE /users/:id/follow',
      'GET /users/:id/feed', 'POST /posts', 'GET /posts', 'GET /posts/:id',
      'PUT /posts/:id', 'DELETE /posts/:id', 'POST /posts/:id/like',
      'DELETE /posts/:id/like', 'GET /posts/:id/comments', 'POST /posts/:id/comments'
    ]
  });
});

// Users
app.post('/users', (req, res) => {
  const { username, name } = req.body || {};
  if (typeof username !== 'string' || username.trim().length < 2) {
    return res.status(400).json({ error: 'username must contain at least 2 characters.' });
  }
  if (users.some((user) => user.username.toLowerCase() === username.trim().toLowerCase())) {
    return res.status(409).json({ error: 'Username already exists.' });
  }
  const user = {
    id: nextUserId++,
    username: username.trim(),
    name: typeof name === 'string' && name.trim() ? name.trim() : username.trim(),
    following: []
  };
  users.push(user);
  return res.status(201).json(publicUser(user));
});

app.get('/users/:id', (req, res) => {
  const id = parseId(req.params.id);
  const user = id && findUser(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  return res.json(publicUser(user));
});

app.post('/users/:id/follow', (req, res) => {
  const targetId = parseId(req.params.id);
  const target = targetId && findUser(targetId);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  const currentUser = requireUser(req, res);
  if (!currentUser) return undefined;
  if (currentUser.id === target.id) return res.status(400).json({ error: 'A user cannot follow themselves.' });
  if (!currentUser.following.includes(target.id)) currentUser.following.push(target.id);
  return res.json({ message: 'User followed.', user: publicUser(currentUser) });
});

app.delete('/users/:id/follow', (req, res) => {
  const targetId = parseId(req.params.id);
  const target = targetId && findUser(targetId);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  const currentUser = requireUser(req, res);
  if (!currentUser) return undefined;
  currentUser.following = currentUser.following.filter((id) => id !== target.id);
  return res.json({ message: 'User unfollowed.', user: publicUser(currentUser) });
});

app.get('/users/:id/feed', (req, res) => {
  const id = parseId(req.params.id);
  const user = id && findUser(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const authorIds = new Set([user.id, ...user.following]);
  return res.json(posts.filter((post) => authorIds.has(post.authorId)).map(publicPost));
});

// Posts
app.post('/posts', (req, res) => {
  const { title, content, authorId } = req.body || {};
  const author = authorId === undefined ? null : findUser(parseId(authorId));
  if (authorId !== undefined && !author) return res.status(400).json({ error: 'authorId must refer to an existing user.' });
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'title is required.' });
  if (typeof content !== 'string' || !content.trim()) return res.status(400).json({ error: 'content is required.' });
  const post = {
    id: nextPostId++,
    title: title.trim(),
    content: content.trim(),
    authorId: author.id,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  posts.push(post);
  return res.status(201).json(publicPost(post));
});

app.get('/posts', (req, res) => {
  const authorId = req.query.authorId ? parseId(req.query.authorId) : null;
  const result = authorId ? posts.filter((post) => post.authorId === authorId) : posts;
  return res.json(result.map(publicPost));
});

app.get('/posts/:id', (req, res) => {
  const post = getPostId(req, res);
  return post ? res.json(publicPost(post)) : undefined;
});

app.put('/posts/:id', (req, res) => {
  const post = getPostId(req, res);
  if (!post) return undefined;
  const author = findUser(parseId(req.body.authorId));
  if (!author || author.id !== post.authorId) return res.status(403).json({ error: 'Only the post author can update this post.' });
  if (typeof req.body.title !== 'string' || !req.body.title.trim()) return res.status(400).json({ error: 'title is required.' });
  if (typeof req.body.content !== 'string' || !req.body.content.trim()) return res.status(400).json({ error: 'content is required.' });
  post.title = req.body.title.trim();
  post.content = req.body.content.trim();
  post.updatedAt = new Date().toISOString();
  return res.json(publicPost(post));
});

app.delete('/posts/:id', (req, res) => {
  const post = getPostId(req, res);
  if (!post) return undefined;
  const authorId = parseId(req.header('x-user-id') || req.body.userId);
  if (authorId !== post.authorId) return res.status(403).json({ error: 'Only the post author can delete this post.' });
  posts.splice(posts.indexOf(post), 1);
  return res.status(204).send();
});

app.post('/posts/:id/like', (req, res) => {
  const post = getPostId(req, res);
  if (!post) return undefined;
  const user = requireUser(req, res);
  if (!user) return undefined;
  if (!post.likes.includes(user.id)) post.likes.push(user.id);
  return res.json({ message: 'Post liked.', post: publicPost(post) });
});

app.delete('/posts/:id/like', (req, res) => {
  const post = getPostId(req, res);
  if (!post) return undefined;
  const user = requireUser(req, res);
  if (!user) return undefined;
  post.likes = post.likes.filter((id) => id !== user.id);
  return res.json({ message: 'Like removed.', post: publicPost(post) });
});

app.get('/posts/:id/comments', (req, res) => {
  const post = getPostId(req, res);
  return post ? res.json(post.comments) : undefined;
});

app.post('/posts/:id/comments', (req, res) => {
  const post = getPostId(req, res);
  if (!post) return undefined;
  const user = requireUser(req, res);
  if (!user) return undefined;
  if (typeof req.body.content !== 'string' || !req.body.content.trim()) {
    return res.status(400).json({ error: 'content is required.' });
  }
  const comment = {
    id: nextCommentId++,
    postId: post.id,
    userId: user.id,
    username: user.username,
    content: req.body.content.trim(),
    createdAt: new Date().toISOString()
  };
  post.comments.push(comment);
  return res.status(201).json(comment);
});

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error.' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Mini-Twitter API running on http://localhost:${PORT}`));
}

module.exports = app;
