# How many people visited my website?

Ask your agent:

> How many people visited my Cloudflare site?

## For the agent

Run this with the `posthog` MCP server's `execute-sql` tool, in project `548763`. It is read-only, and the owner does not need to open PostHog.

```sql
SELECT
    uniq(distinct_id) AS visitors,
    count() AS pageviews,
    uniqIf(distinct_id, timestamp >= now() - INTERVAL 7 DAY) AS visitors_last_7_days,
    countIf(timestamp >= now() - INTERVAL 7 DAY) AS pageviews_last_7_days
FROM events
WHERE event = '$pageview'
  AND properties.$host = 'dahiya.pages.dev'
  AND timestamp >= now() - INTERVAL 30 DAY
```

Answer in this form, then stop. Add days, countries, pages or referrers only if asked.

> **X people visited `dahiya.pages.dev` in the last 30 days** (Y page views). Z of them came in the last 7 days.

Good to know:

- Counting started on Dec 15, 2026. Earlier visits were not recorded.
- Each browser counts as one visitor. The owner's visits and test visits are included.
- If the query fails, say so. Do not report it as zero visitors.

## Vercel site

Only if asked about `tushar-6666.vercel.app`. Run from the repo root. Drop `--aggregation unique/visitorId` to get page views.

```sh
npm exec --yes --package=vercel@66.6.0 -- vercel metrics vercel.analytics.page_view.count \
  --aggregation unique/visitorId \
  --scope tusharxoxoxos-projects --project dillonis-online \
  --environment production --since 30d
```

Vercel counts a person again each day they return, so do not add its number to the PostHog one.
