#!/bin/sh
# Commits what is staged with the message given, pushes the branch, and shows main's FEEDBACK.md if there is one.
set -e
git commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QgbjAXsLZLGfuJ25BwjwCn"
git push -q origin claude/no-bars
git fetch -q origin main
git log -1 --oneline
git show origin/main:docs/lanes/no-bars/FEEDBACK.md 2>/dev/null || echo "no FEEDBACK.md on main"
