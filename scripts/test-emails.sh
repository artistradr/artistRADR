#!/usr/bin/env bash
# scripts/test-emails.sh
#
# Pulls the email-branding branch, type-checks the email functions, then sends real test
# emails through the deployed functions so you can look at them in your inbox.
#
# Run from the repo root:
#   WEBHOOK_SECRET=xxxx TEST_EMAIL=you@example.com bash scripts/test-emails.sh
#
# WEBHOOK_SECRET is the same value as the Edge Function secret / vault entry "webhook_secret".
# By default only the artist-facing emails are sent (they go to TEST_EMAIL).
# Set SEND_ADMIN=1 to also send the two team emails, which go to support@artistradr.com.

set -euo pipefail

BRANCH="${BRANCH:-email-branding}"
BASE="https://rjivkemajotafjvtalol.supabase.co/functions/v1"
FUNCTIONS=(notify-playlist-submission notify-submission-status notify-spotlight)

# ---- 1. Pull ---------------------------------------------------------------
if [ -n "$(git status --porcelain)" ]; then
  echo "You have uncommitted changes. Commit or stash them first, then run this again." >&2
  exit 1
fi
git fetch origin "$BRANCH"
if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
  git switch "$BRANCH"
else
  git switch -c "$BRANCH" --track "origin/$BRANCH"
fi
git pull --ff-only origin "$BRANCH"
echo "On branch $(git branch --show-current) at $(git rev-parse --short HEAD)"

# ---- 2. Type-check ---------------------------------------------------------
if command -v deno >/dev/null 2>&1; then
  for fn in "${FUNCTIONS[@]}"; do
    echo "deno check $fn"
    deno check "supabase/functions/$fn/index.ts"
  done
else
  echo "deno is not installed, skipping the type check"
fi

# ---- 3. Send test emails ---------------------------------------------------
: "${WEBHOOK_SECRET:?Set WEBHOOK_SECRET to run the live email tests}"
: "${TEST_EMAIL:?Set TEST_EMAIL to the address that should receive the artist emails}"

NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

send() {
  local label="$1" fn="$2" json="$3" out code
  out="$(mktemp)"
  code="$(curl -sS -o "$out" -w '%{http_code}' -X POST "$BASE/$fn" \
    -H 'Content-Type: application/json' \
    -H "x-webhook-secret: $WEBHOOK_SECRET" \
    -d "$json")"
  if [ "$code" = "200" ]; then
    echo "OK    $label"
  else
    echo "FAIL  $label (HTTP $code): $(cat "$out")"
  fi
  rm -f "$out"
}

# Artist-facing: playlist submission approved / rejected
for s in approved rejected; do
  send "playlist $s" notify-submission-status "{\"status\":\"$s\",\"payload\":{\"artistName\":\"Test Artist\",\"trackName\":\"Test Track\",\"email\":\"$TEST_EMAIL\"}}"
done

# Artist-facing: spotlight approved / rejected
for s in approved rejected; do
  send "spotlight $s" notify-spotlight "{\"event\":\"status\",\"status\":\"$s\",\"payload\":{\"artist_name\":\"Test Artist\",\"email\":\"$TEST_EMAIL\"}}"
done

# Team emails (go to support@artistradr.com), only when asked for.
# The artist name has HTML in it on purpose: it should show as plain text, not as bold.
if [ "${SEND_ADMIN:-0}" = "1" ]; then
  send "team: new playlist submission" notify-playlist-submission "{\"payload\":{\"artistName\":\"<b>Test</b> Artist\",\"trackName\":\"Test Track\",\"genre\":\"Afrobeats\",\"spotifyLink\":\"https://open.spotify.com/track/test\",\"email\":\"$TEST_EMAIL\",\"notes\":\"Line one\\nLine two\"},\"spotify_verified\":true,\"instagram_verified\":false,\"youtube_verified\":true,\"submitted_at\":\"$NOW\"}"

  send "team: new spotlight submission" notify-spotlight "{\"event\":\"new\",\"submitted_at\":\"$NOW\",\"payload\":{\"artist_name\":\"<b>Test</b> Artist\",\"email\":\"$TEST_EMAIL\",\"bio\":\"Short bio.\\nSecond line.\",\"featured_track_url\":\"https://open.spotify.com/track/test\",\"instagram_url\":\"https://instagram.com/test\",\"photo_url\":\"https://example.com/photo.jpg\",\"other_links\":\"https://example.com\",\"notes\":\"Test note\"}}"
else
  echo "Skipped the team emails. Run again with SEND_ADMIN=1 to send them to support@artistradr.com."
fi

echo "Done. Check the inbox for $TEST_EMAIL."
