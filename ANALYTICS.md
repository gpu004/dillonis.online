# How is my website doing?

Ask your agent:

> How is my website doing?

## For the agent

Run these with the `posthog` MCP server's `execute-sql` tool, in project `548763`. They are read-only, and the owner does not need to open PostHog.

Visitors and page views:

```sql
SELECT
    uniq(person_id) AS visitors,
    count() AS pageviews,
    uniqIf(person_id, timestamp >= now() - INTERVAL 7 DAY) AS visitors_last_7_days
FROM events
WHERE event = '$pageview'
  AND properties.$host = 'dahiya.pages.dev'
  AND NOT properties.$virt_is_bot
  AND timestamp >= now() - INTERVAL 30 DAY
```

Top clicks:

```sql
SELECT
    properties.link AS link,
    count() AS opens
FROM events
WHERE event = 'link_opened'
  AND properties.$host = 'dahiya.pages.dev'
  AND NOT properties.$virt_is_bot
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY link
ORDER BY opens DESC
LIMIT 5
```

Answer in this form, then stop. Add days, countries, pages or referrers only if asked.

> **Last 30 days:** X visitors, Y page views. Z visitors came in the last 7 days.
> **Top clicks:** GitHub A, LinkedIn B, openchaos C

Good to know:

- Page views were first counted on Dec 15, 2026. Link clicks came later, so no clicks before their first event means "not recorded", not zero.
- Each browser counts as one visitor. Browsers where the owner opened `/?me` are not counted from then on. Earlier owner visits, mostly from Brooklyn, are still included.
- PostHog misses some bots. Bursts of single direct visits from Council Bluffs or Dulles are probably data centers, not people.
- If a query fails, say so. Do not report it as zero.
