#!/usr/bin/env bash
# Writes the descriptions of the APIs again, and the types that the web app takes from them.
# Run it after a change in what a service answers. Needs Docker, because the services start for it.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd services && ./mvnw -B -q test -DupdateApi=true -Dsurefire.failIfNoSpecifiedTests=false \
  '-Dtest=OpenAddressesTest,CourseIntegrationTest,LessonCompletionIntegrationTest,LessonToXpIntegrationTest,EventsIntegrationTest')
(cd frontend && npm run -s api:types)
git status --short frontend/api frontend/src/lib/apiTypes
