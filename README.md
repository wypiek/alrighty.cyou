# alrighty.cyou

A page for all your links, at `alrighty.cyou/yourname`.

- Links, headings and text, sorted by drag or arrow keys
- Links that appear and disappear at set times
- Eight themes and three key shapes
- Contact card, share key and QR code on every page
- Views and presses per day, per link and per site, without cookies or visitor tracking
- Sign up with a name and password; a recovery code stands in for email
- Download or delete everything at any time

## Run it

Needs Node 22.18 or newer. Everything is kept in one SQLite file.

```sh
npm install
npm run dev        # http://localhost:3000
npm test
npm run build && npm start
```

| Variable | |
|---|---|
| `ALRIGHTY_DB` | where the database lives; `data/alrighty.db` if unset |
| `ALRIGHTY_INSECURE_COOKIE=1` | allows signing in over plain http, for testing a build |

## Put it online

It needs a server with a disk that survives restarts, and one running copy of the
app. Hosts that run each request in a throwaway container will lose the database.
Put it behind a proxy that handles HTTPS and sets `X-Forwarded-For`, which the
sign-in limits rely on. Back up the database with `sqlite3 data/alrighty.db ".backup copy.db"`.

## Design

Links use [OriginKit](https://www.originkit.dev)'s Tactile Button
(`src/components/originkit`, under OriginKit's licence). The other parts in
`src/components/keys.tsx` are made to match it: a cap on a fixed plate that changes
colour on hover and goes flush when pressed. A key that is down is a key that is on.

A theme is one line in `src/lib/themes.ts`. The tests check that its text is readable.
