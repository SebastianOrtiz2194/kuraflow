<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.webp">
  <img src="docs/images/banner-light.webp" alt="KuraFlow. Learn Japanese and English, one stop at a time. A train passes Mount Fuji, and a ferry crosses Sydney Harbour." width="100%">
</picture>

[![CI](https://github.com/SebastianOrtiz2194/kuraflow/actions/workflows/ci.yml/badge.svg)](https://github.com/SebastianOrtiz2194/kuraflow/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-51608F)
![Spring Boot 4](https://img.shields.io/badge/Spring_Boot-4-51608F)
![Next.js 16](https://img.shields.io/badge/Next.js-16-51608F)
[![MIT license](https://img.shields.io/badge/License-MIT-CF6244)](LICENSE)

KuraFlow is a web app for learning **Japanese** (JLPT N5–N3) and **English** (CEFR A1–C1), one stop at a time. Each level is a line and each lesson is a stop. For Japanese you take a train past Mount Fuji, and for English a ferry across Sydney Harbour. Flashcards come back when it is time to review them, and every study day puts a stamp in your book.

Behind it are five Spring Boot services and an API gateway. They talk through Kafka and keep their data in PostgreSQL and Redis. The web app is made with Next.js.

*Kura* (倉) is a storehouse: a place to keep what you learn. The cat in the logo winks with a く, the *ku* in *Kura*.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.webp">
  <img src="docs/images/dashboard-light.webp" alt="The dashboard: the next lesson, the cards to review, and a train that travels past Mount Fuji from lesson to lesson." width="100%">
</picture>

## What you can do

- **Take short lessons.** 88 of them, with multiple choice, gaps to fill and sentences to build. A practice quiz mixes what you finished.
- **Review flashcards.** 1,598 cards, with readings for the Japanese ones. You rate each card, and the SM-2 algorithm sets its next review date.
- **Keep going.** Daily quests, badges, XP and leaderboards. Each study day puts a stamp in your book, and a freeze saves the streak when you need a day off.
- **Learn anywhere.** It works on a phone and in the dark. Your settings follow your account, and a day ends at your own midnight.

<table>
  <tr>
    <td width="24%" rowspan="2"><img src="docs/images/phone.webp" alt="The dashboard on a phone, with the lessons along the track."></td>
    <td><img src="docs/images/streak.webp" alt="The stamp book: one page for today and a stamp for every study day of the month."></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/lesson.webp" alt="An exercise with the right answer, and why it is right." width="62%"></td>
  </tr>
</table>

## How it works

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#FFFBF3", "primaryTextColor": "#3D312B", "primaryBorderColor": "#CF6244", "lineColor": "#9A8A7A", "edgeLabelBackground": "#F7F0E3"}}}%%
flowchart TB
    web([Next.js app]) --> gateway[API gateway]
    gateway --> auth & content & progress & gamification & user
    progress -. lesson or review done .-> gamification
    gamification -. new badge or reminder .-> user
    auth -. new account .-> user
    user -. name and time zone .-> gamification
```

Solid lines are REST calls and dotted lines are Kafka events. The services share one PostgreSQL server, but each one has its own tables and sets them up with Flyway.

| Service | Port | What it does | Uses |
|---|---|---|---|
| `gateway-service` | 8080 | Routes requests, checks tokens, limits request rates | Redis |
| `auth-service` | 8081 | Sign-up, sign-in, sessions and password reset | PostgreSQL, Redis, Kafka |
| `user-service` | 8082 | Profiles, settings and notifications | PostgreSQL, Kafka |
| `content-service` | 8083 | Lessons and flashcards, loaded from JSON on first start | PostgreSQL, Redis |
| `progress-service` | 8084 | Lesson results and review dates | PostgreSQL, Kafka |
| `gamification-service` | 8085 | XP, streaks, quests, badges and leaderboards | PostgreSQL, Redis, Kafka |

### Worth a look in the code

- **Two devices can't both earn a lesson's XP**, even when they finish it at the same moment. [Code](services/progress-service/src/main/java/com/kuraflow/progress/service/impl/ProgressServiceImpl.java) · [Test](services/progress-service/src/test/java/com/kuraflow/progress/service/impl/ConcurrentCompletionTest.java)
- **Refresh tokens work only once.** Using an old one again ends the session, through an atomic Redis script. [Code](services/auth-service/src/main/java/com/kuraflow/auth/service/RedisRefreshTokenStore.java)
- **No XP is lost.** A lesson and its message are saved in one transaction, and the message is sent until Kafka has it. [Code](services/shared-lib/src/main/java/com/kuraflow/shared/outbox/OutboxRelay.java) · [Test](services/progress-service/src/test/java/com/kuraflow/progress/OutboxTest.java)
- **No XP counts twice.** Every change is a line in a ledger with a unique source, and the leaderboards can be built again from it. [Code](services/gamification-service/src/main/java/com/kuraflow/gamification/service/XpService.java) · [Test](services/gamification-service/src/test/java/com/kuraflow/gamification/LessonToXpIntegrationTest.java)
- **Password reset links work only once**, for 30 minutes. Redis keeps only a hash of each link, and a new password ends every session of the account. [Code](services/auth-service/src/main/java/com/kuraflow/auth/service/PasswordResetService.java) · [Test](services/auth-service/src/test/java/com/kuraflow/auth/service/RedisPasswordResetStoreTest.java)
- **Failed events are retried** with growing delays, then moved to a dead-letter topic, so one bad message never stops the others. [Code](services/shared-lib/src/main/java/com/kuraflow/shared/kafka/EventListenerAutoConfiguration.java)
- **The web app takes its types from the services.** Each service compares its API with a [description](frontend/api), and a test fails when it is out of date. `scripts/update-api.sh` writes it again. [Client](frontend/src/lib/api.ts)
- **Rate limits fit the request:** by address before sign-in, by user after it. The tests run against a real Redis. [Test](services/gateway-service/src/test/java/com/kuraflow/gateway/RateLimitTest.java)

## Run it

You only need Docker.

```bash
git clone https://github.com/SebastianOrtiz2194/kuraflow.git
cd kuraflow
cp .env.example .env
```

In `.env`, set `DB_PASSWORD` to any password and `JWT_SECRET` to the output of `openssl rand -base64 48`. Then build and start everything:

```bash
docker compose -f docker-compose.staging.yml up -d --build
```

The first time it downloads and builds everything, which takes a few minutes. Then open <http://localhost:3000> and create an account. The emails that the app sends, like password resets, wait for you at <http://localhost:8025>. To stop, run `docker compose -f docker-compose.staging.yml down`. Add `-v` to delete the data too.

<details>
<summary><b>Run it for development</b></summary>

<br>

This also needs JDK 21 and Node.js 24. Set `DB_PASSWORD=password` in `.env`, which is what the development database uses.

```bash
docker compose -f infra/docker-compose.yml up -d
cd services
./mvnw install -DskipTests
```

Start each service in its own terminal, from `services/`, and the gateway last:

```bash
set -a; source ../.env; set +a
./mvnw -pl auth-service spring-boot:run   # then user, content, progress, gamification, gateway
```

Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

The content API is documented at <http://localhost:8083/swagger-ui.html>. The services on ports 8082, 8084 and 8085 have the same page.

</details>

<details>
<summary><b>Settings</b></summary>

<br>

| Variable in `.env` | Needed | What it is |
|---|---|---|
| `DB_PASSWORD` | Yes | PostgreSQL password |
| `JWT_SECRET` | Yes | Signs the sign-in tokens. At least 32 bytes, the same for every service |
| `DB_USERNAME` | No | PostgreSQL user. `KuraFlow` by default |
| `DB_URL` | No | Database address when you run the services yourself |
| `TRUSTED_PROXIES` | No | How many reverse proxies stand in front of the gateway. `0` by default. Set it when you add one, so rate limits count each visitor and not the proxy |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | No | Your email provider. Without them, emails stay in a local inbox at <http://localhost:8025> |
| `MAIL_SECURE` | With a real provider | `true` signs in to the mail server and encrypts the connection |
| `MAIL_FROM` | No | The sender of the emails |
| `FRONTEND_URL` | No | Where the links in emails go. `http://localhost:3000` by default |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | No | Web push keys and contact |

The frontend reads `NEXT_PUBLIC_API_URL` from `frontend/.env.local`. The default is `http://localhost:8080/api`.

</details>

<details>
<summary><b>Measure it</b></summary>

<br>

With the whole app running, this shows how much memory each part holds, and how fast the app answers 16 requests at a time:

```bash
node scripts/measure.mjs kuraflow
```

</details>

## Tests

```bash
(cd services && ./mvnw verify)                             # needs Docker for the integration tests
(cd frontend && npm ci && npm run lint && npm test)
(cd frontend && npx playwright install firefox && npm run build && npm run e2e)
(cd frontend && npm run e2e:app)                           # the whole app has to be running
```

All of them run on every pull request. The last one signs up, does two lessons and follows the XP through every service, with nothing faked.

## License

[MIT](LICENSE)

The moon in the dark theme comes from the [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) by NASA's Scientific Visualization Studio. The fonts are under the [SIL Open Font License](frontend/src/app/fonts/OFL.txt).
