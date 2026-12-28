# alrighty.cyou

One page for your links, music and everything else, with every setting open to everybody. No plans, no
paid tier.

## Run it

You need Node 22.18 or newer.

```sh
npm install
npm run dev        # http://localhost:3000
```

For real use:

```sh
npm ci
npm run build
npm start
```

Accounts, pages and uploads are kept in one folder: a SQLite database and a `files` directory. **Host it
somewhere with a disk that lasts** (a VPS, Fly.io or Railway with a volume). On Vercel and other
serverless hosts the folder is thrown away and everyone's pages go with it. Back that folder up and you've
backed up the site. Run one copy of the server, behind a proxy that handles HTTPS.

### With Docker and Caddy

```sh
docker compose up -d --build
```

The site listens on `127.0.0.1:31738`, so only the machine itself can reach it. Point Caddy at it:

```
alrighty.cyou {
	encode zstd gzip
	reverse_proxy 127.0.0.1:31738 {
		header_up -Cf-Connecting-Ip
		header_up -Cf-Ipcountry
		header_up -X-Vercel-Ip-Country
	}
}

www.alrighty.cyou {
	redir https://alrighty.cyou{uri} permanent
}
```

The `header_up` lines stop visitors making up an address to get round the sign-in limits. Behind Cloudflare's
proxy, take them out. Settings go in a `.env` file next to `compose.yaml`. To update, `git pull` and run the
command again.

Accounts and uploads are in the `data` volume, which `docker compose down -v` deletes. To back it up:

```sh
docker compose stop
docker compose run --rm --no-deps -T web tar czf - -C /data . > backup.tgz
docker compose start
```

## Owner, verified, staff and developers

Nobody can make these badges for themselves. They're given out on the server, from this folder (with `sudo`
if Docker needs it):

```sh
./admin.sh owner <name>        # Owner badge and the admin panel, over everyone else
./admin.sh verify <name>       # Verified badge
./admin.sh staff <name>        # Staff badge and the admin panel
./admin.sh developer <name>    # Developer badge and the admin panel
./admin.sh list                # who has one
```

`unowner`, `unverify`, `unstaff` and `undeveloper` take them away again, and `unsuspend` lifts a suspension. The
panel is at `/dash/admin`: finding people, verifying them, removing badges they made, and suspending or deleting
accounts. Changing an account's name takes Verified away.

Staff and developers can't do anything to the owner's account, and can't suspend, delete or appoint each other.
The owner can do all of that, to them and to their own account. Only the script can choose the owner.

What counts as a fake is in `src/lib/claims.ts`.

## Settings

All optional, set as environment variables.

| Name | What it does | Without it |
| --- | --- | --- |
| `ALRIGHTY_URL` | The public address, used in embeds and upload links | `https://alrighty.cyou` for embeds, the request's own host for uploads |
| `ALRIGHTY_DATA` | Where accounts and files live | `./data` |
| `ALRIGHTY_QUOTA_MB` | Storage for each account | 1024 |
| `LASTFM_API_KEY` | Turns on the Last.fm widget | the widget says it isn't answering |
| `GITHUB_TOKEN` | Lets the GitHub widget look up 5,000 people an hour; a token with no permissions is enough | 60 an hour |
| `ALRIGHTY_INSECURE_COOKIE` | Set to `1` to sign in over plain HTTP with a production build | HTTPS only |

Countries come from Cloudflare's or Vercel's header if there is one, and otherwise from the visitor's
time zone. The sign-in limits go by the address in `cf-connecting-ip` or `x-forwarded-for`, so your proxy
should set one of those itself and not pass on what a visitor sent.

## Where things are

```
src/lib/doc.ts      what a page is: every setting, its limits and its default
src/lib/platforms.ts  the sites you can link to
src/profile/        draws a page, with its effects, widgets and player
src/dash/           the editor and the rest of the dashboard
src/site/           front page, sign in, templates
src/server/         accounts, files, stats, live widgets and the API
public/icons/       one single-colour SVG for each site
```

Presets are in `src/lib/presets.ts`. One is just a set of values for these settings, and the first is what new
pages start with.

What buttons, cards and picture frames can be made of (glass, neon, denim, brushed steel and so on) is in
`src/profile/materials.css`, one block each, drawn from the page's own colours so they work with any of them.
The street map behind Bump is `startMap` in `src/profile/fx/background.ts`.

To add a setting, put it in `doc.ts`, use it in `src/profile`, and give it a control in
`src/dash/Editor.tsx`. Pages saved before it existed pick up the default.

## Design

Everything you press is a key: a cap on a fixed plate that changes colour under the pointer and goes
flush when pressed. A key that is down is a key that is on. Text goes in sockets, the well a key would
sit in. The colours and both shapes are at the top of `src/app/globals.css` (`.btn`, `.keys`, `.in`).
People’s own pages can look like anything.

The site icon is `src/app/icon.svg`, with PNG and ICO copies next to it and in `public/`. `src/site/Mark.tsx` draws it
inside pages. The link under every profile uses it in one colour, white or dark to suit the background (`src/profile/tone.ts`).

## Checks

```sh
npm test
npm run typecheck
```

Other people's work used here is listed in [`licenses/`](licenses/README.md).
