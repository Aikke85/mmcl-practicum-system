#!/usr/bin/env bash
# SessionStart hook: show the current GitHub state so a new session can compare it
# with docs/practicumsystem-handoff.md (section 0 and 7) before trusting the handoff.
# Read-only: fetches remote refs, never pulls, merges or pushes.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

echo "== GitHub state at session start ($(date '+%Y-%m-%d %H:%M')) =="
if timeout 25 git fetch --prune --quiet 2>/dev/null; then
  echo "git fetch --prune: OK"
else
  echo "git fetch --prune: FAILED (offline or no access). The branch list below is from the last successful fetch and may be out of date."
fi

echo
echo "-- Branches on GitHub (origin) --"
git for-each-ref refs/remotes/origin --sort=-committerdate \
  --format='%(refname:short) %(objectname:short) %(committerdate:short) %(subject)' \
  | grep -v '^origin/HEAD ' | grep -v '^origin '

echo
echo "-- origin/feature/coordinator (what Vercel deploys), last 5 commits --"
git log --oneline -5 origin/feature/coordinator 2>/dev/null || echo "(origin/feature/coordinator not found)"

echo
echo "-- Local branch and uncommitted work --"
git status -sb | head -30

branch=$(git branch --show-current 2>/dev/null)
if [ -n "$branch" ] && git rev-parse --verify -q "origin/$branch" >/dev/null; then
  read -r behind ahead < <(git rev-list --left-right --count "origin/$branch...$branch" 2>/dev/null)
  echo "Local $branch vs origin: ahead $ahead, behind $behind."
  if [ "${behind:-0}" -gt 0 ]; then
    echo "BEHIND GitHub (likely pushed from the other machine). Ask aike before running: git pull --ff-only"
  fi
fi

echo
echo "-- Last 10 commits on this branch --"
git log --oneline -10

echo
echo "-- docs/practicumsystem-handoff.md --"
if [ -f docs/practicumsystem-handoff.md ]; then
  head -80 docs/practicumsystem-handoff.md
else
  echo "(no handoff file)"
fi

echo
echo "Compare the GitHub state above with section 7 of the handoff. If they differ, GitHub wins: tell the user what differs, then update the handoff. End the session with /handoff."
exit 0
