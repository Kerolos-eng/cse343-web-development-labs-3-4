#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3000}"
BASE="http://localhost:${PORT}"
TMP="$(mktemp -d)"
trap 'kill "$SERVER_PID" 2>/dev/null || true; rm -rf "$TMP"' EXIT

node server.js >"$TMP/server.log" 2>&1 &
SERVER_PID=$!
sleep 1

request() {
  curl -fsS "$@"
}

request -X POST "$BASE/users" -H 'Content-Type: application/json' -d '{"username":"alice","name":"Alice"}' >"$TMP/alice.json"
request -X POST "$BASE/users" -H 'Content-Type: application/json' -d '{"username":"bob","name":"Bob"}' >"$TMP/bob.json"

request -X POST "$BASE/posts" -H 'Content-Type: application/json' -d '{"title":"Hello","content":"My first post","authorId":1}' >"$TMP/post.json"
request "$BASE/posts" >"$TMP/posts.json"
request -X POST "$BASE/users/2/follow" -H 'x-user-id: 1' >"$TMP/follow.json"
request "$BASE/users/1/feed" >"$TMP/feed.json"
request -X POST "$BASE/posts/1/like" -H 'x-user-id: 2' >"$TMP/like.json"
request -X POST "$BASE/posts/1/comments" -H 'x-user-id: 2' -H 'Content-Type: application/json' -d '{"content":"Nice post!"}' >"$TMP/comment.json"
request "$BASE/posts/1/comments" >"$TMP/comments.json"

python3 - "$TMP" <<'PY'
import json, sys
from pathlib import Path
p = Path(sys.argv[1])
assert json.loads((p/'alice.json').read_text())['id'] == 1
assert json.loads((p/'post.json').read_text())['id'] == 1
assert len(json.loads((p/'feed.json').read_text())) == 1
assert json.loads((p/'like.json').read_text())['post']['likes'] == 1
assert len(json.loads((p/'comments.json').read_text())) == 1
print('All Lab 8 smoke tests passed.')
PY
