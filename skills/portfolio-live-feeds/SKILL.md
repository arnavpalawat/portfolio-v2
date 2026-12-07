---
name: portfolio-live-feeds
description: Add live data widgets to a personal portfolio - a Spotify "now playing / last played" card, a GitHub contribution heatmap with hover tooltips, and a language-breakdown bar set - using server-side route handlers that keep tokens secret and cache responses. Use when the user wants live Spotify, GitHub activity or stats on their site, like suryaa.xyz or sh1v.com.
---

# Live feeds for a portfolio

Both reference portfolios show live data: suryaa.xyz shows a GitHub commit count, and sh1v.com has a Spotify now-playing / top-tracks panel, a GitHub contribution graph with per-day tooltips, and a language breakdown. This skill adds the same widgets with a secure, cached pattern.

## Rules

1. **Tokens never reach the browser.** All third-party calls go through a server route (Next.js route handler, Astro endpoint, or a small serverless function).
2. **Cache on the server.** Spotify and GitHub both rate-limit. Cache for 60s (Spotify) and 1h (GitHub contributions).
3. **Poll gently on the client.** Spotify every 60s, GitHub once per page load.
4. **Always have an empty state.** Show "nothing playing" or "nothing logged yet", never a spinner that hangs.
5. **Put the user's own credentials in env vars**, never in the repo. Ask the user to create the credentials themselves; do not generate them.

## Spotify now playing

Setup (user does this): create an app at the Spotify developer dashboard, request the scopes `user-read-currently-playing user-read-recently-played`, and run the one-time OAuth flow to obtain a refresh token. Store `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` in env.

Server route (`/api/spotify/now-playing`):

```ts
// app/api/spotify/now-playing/route.ts (Next.js)
export const revalidate = 60;

async function accessToken() {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(
        `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
      ).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: process.env.SPOTIFY_REFRESH_TOKEN!,
    }),
  });
  return (await res.json()).access_token as string;
}

export async function GET() {
  const token = await accessToken();
  const np = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (np.status === 204 || !np.ok) {
    // nothing playing: fall back to recently played
    const rp = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const last = (await rp.json()).items?.[0]?.track;
    return Response.json({ isPlaying: false, track: last ?? null });
  }
  const data = await np.json();
  return Response.json({
    isPlaying: data.is_playing,
    progressMs: data.progress_ms,
    track: {
      name: data.item?.name,
      artist: data.item?.artists?.map((a: { name: string }) => a.name).join(", "),
      album: data.item?.album?.name,
      url: data.item?.external_urls?.spotify,
    },
  });
}
```

Client widget: fetch the route on mount, then every 60s (`setInterval`, abort on unmount). When `isPlaying` is true, show a red live dot with `ping` animation and advance a progress bar from `progressMs` locally. Show "Last played" in mono when false.

## GitHub contribution graph

Setup (user does this): create a fine-grained personal access token with read-only public access. Store as `GITHUB_TOKEN`. Use the GraphQL API.

```ts
// app/api/github/contributions/route.ts
export const revalidate = 3600;

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

export async function GET() {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { login: process.env.GITHUB_LOGIN } }),
  });
  const cal = (await res.json()).data.user.contributionsCollection.contributionCalendar;
  return Response.json(cal);
}
```

Render: a grid of 7-row columns (weeks), each cell 10-11px square, 2px radius. Colour levels from the count quartiles, using ink tones for 0 and red at 3-4 opacities for activity (red/30, red/55, red/80, full red). Tooltip on hover or tap: "`N` contributions on `Mon D, YYYY`". Show the total and "last 7 days" in mono above the grid.

## Language breakdown

Use the GitHub REST endpoint `GET /repos/{owner}/{repo}/languages` for each pinned repo (or the user's public repos), sum bytes, and return percentages. Cache with `revalidate = 86400`. Render as a 4px stacked bar, then a list of language names with mono percentages. Keep the top 6 and group the rest as "other".

## Done checklist

- [ ] No token appears in client bundles (`grep -r "GITHUB_TOKEN" .next/static` should be empty).
- [ ] Each route returns a sensible empty state with no env vars set.
- [ ] Widgets have keyboard-accessible tooltips (focusable cells with `aria-label`).
- [ ] Polling stops when the tab is hidden (`document.visibilityState`).
