#!/usr/bin/env bash
set -euo pipefail

# Manual batched Git push helper for ayee71/Mmurtii
# Handles intermittent connections and avoids large single-commit 503 timeouts.

REPO_URL="${MMURTII_REPO_URL:-https://github.com/ayee71/Mmurtii.git}"
BRANCH="${MMURTII_BRANCH:-main}"
BATCH_SIZE="${BATCH_SIZE:-80}"
MAX_RETRIES="${MAX_RETRIES:-5}"

echo "=== SeeraAI Pro -> ayee71/Mmurtii Resilient Push Helper ==="
echo "Target Repository: $REPO_URL (branch: $BRANCH)"

if ! command -v git >/dev/null 2>&1; then
  echo "ERROR: 'git' is not installed or not in PATH."
  exit 1
fi

if [ ! -d ".git" ]; then
  echo "Initializing local git repository on branch '$BRANCH'..."
  git init -b "$BRANCH"
fi

# Ensure local commit author identity exists so commits never fail in fresh containers
if [ -z "$(git config user.name || true)" ]; then
  git config user.name "${GIT_AUTHOR_NAME:-SeeraAI Sync}"
fi
if [ -z "$(git config user.email || true)" ]; then
  git config user.email "${GIT_AUTHOR_EMAIL:-sync@seeraai.local}"
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "$REPO_URL"
else
  git remote set-url origin "$REPO_URL"
fi

# Improve stability on large pushes or intermittent networks
git config http.postBuffer 524288000
git config http.lowSpeedLimit 1000
git config http.lowSpeedTime 60

# Optional non-interactive auth via GITHUB_TOKEN env var (never saved to .git/config or echoed)
GIT_AUTH_ARGS=()
if [ -n "${GITHUB_TOKEN:-}" ]; then
  BASIC_CREDS="$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')"
  GIT_AUTH_ARGS=(-c "http.extraheader=AUTHORIZATION: basic ${BASIC_CREDS}")
  export GIT_TERMINAL_PROMPT=0
fi

run_git_remote() {
  if [ "${#GIT_AUTH_ARGS[@]}" -gt 0 ]; then
    git "${GIT_AUTH_ARGS[@]}" "$@"
  else
    git "$@"
  fi
}

# Sync remote branch metadata into index cleanly (mixed reset preserves working tree files
# AND populates index from origin/$BRANCH so existing remote files are NOT deleted in batch 1)
if run_git_remote ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
  echo "Syncing remote branch '$BRANCH' metadata..."
  run_git_remote fetch origin "$BRANCH"
  if git rev-parse --verify HEAD >/dev/null 2>&1; then
    if ! git merge --no-edit "origin/$BRANCH"; then
      echo "ERROR: Merge conflict detected against origin/$BRANCH. Resolve conflicts, commit, and re-run."
      exit 1
    fi
  else
    git reset --mixed "origin/$BRANCH" >/dev/null
  fi
fi

push_with_retry() {
  local attempt=1
  local delay=5
  local push_output=""
  while [ "$attempt" -le "$MAX_RETRIES" ]; do
    echo "Pushing to origin/$BRANCH (attempt $attempt/$MAX_RETRIES)..."
    set +e
    push_output="$(run_git_remote push -u origin "$BRANCH" 2>&1)"
    local exit_code=$?
    set -e
    if [ "$exit_code" -eq 0 ]; then
      echo "$push_output"
      echo "Push succeeded."
      return 0
    fi

    echo "$push_output"
    local lower_out
    lower_out="$(printf '%s' "$push_output" | tr '[:upper:]' '[:lower:]')"
    if printf '%s' "$lower_out" | grep -qE "authentication failed|invalid username or token|could not read username|permission to .* denied|returned error: 401|returned error: 403"; then
      echo "ERROR: Git authentication/permission failed. Configure GITHUB_TOKEN or Git credentials and re-run."
      return 1
    fi

    echo "Push failed (likely transient network or 503 service unavailable). Retrying in ${delay}s..."
    sleep "$delay"
    delay=$((delay * 2))
    attempt=$((attempt + 1))
  done
  echo "ERROR: Push failed after $MAX_RETRIES attempts. Re-run this script to resume from the last pushed batch."
  return 1
}

# Collect modified, deleted, and untracked files honoring .gitignore
mapfile -t PENDING_FILES < <(git ls-files --modified --deleted --others --exclude-standard)

if [ "${#PENDING_FILES[@]}" -eq 0 ]; then
  echo "No uncommitted file changes. Verifying remote is up to date..."
  push_with_retry
  exit 0
fi

echo "Found ${#PENDING_FILES[@]} pending file changes. Pushing in batches of $BATCH_SIZE..."

total="${#PENDING_FILES[@]}"
batch_num=1
i=0
while [ "$i" -lt "$total" ]; do
  end=$((i + BATCH_SIZE))
  if [ "$end" -gt "$total" ]; then
    end="$total"
  fi

  batch_files=("${PENDING_FILES[@]:i:BATCH_SIZE}")
  git add -A -- "${batch_files[@]}"

  if ! git diff --cached --quiet; then
    git commit -m "chore(sync): batch $batch_num ($((i + 1))-$end of $total files)"
    push_with_retry
  fi

  i="$end"
  batch_num=$((batch_num + 1))
done

echo "All $total pending changes successfully synced to $REPO_URL ($BRANCH)."
