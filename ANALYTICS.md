# Portfolio analytics

Ask your agent from this repo:

> Read `ANALYTICS.md` and pull fresh production analytics from Vercel, Cloudflare, and PostHog for the last 7 days. Show traffic by deployment, where visitors came from, what they viewed, device mix, and any available performance and request metrics. Include exact dates, links to the dashboards, and any gaps in collection or access.

## Before querying

- Use the requested date range. Otherwise use the last seven days ending at the latest complete UTC hour. Keep the same start and end across sources when supported. State the effective range if a source rounds or limits it.
- Use existing signed-in CLI and MCP sessions. Keep this workflow read-only. If sign-in or consent is needed, ask for that step and continue with the other sources.
- Count pageviews, anonymous visitors, sessions, and HTTP requests separately. Vercel counts visitor IDs that reset daily. PostHog groups events by browser and session IDs. Hosting requests can include assets, bots, and monitoring. The same visit can appear in both analytics tools.
- Report geography in aggregate. City and region are IP-based estimates, and a referrer identifies an incoming site. The portfolio uses anonymous tracking and has no visitor accounts.

| Deployment or project                                                   | Where to look                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel production `tushar-6666.vercel.app`                              | Team `tusharxoxoxos-projects`, project `dillonis-online`. [Analytics](https://vercel.com/tusharxoxoxos-projects/dillonis-online/analytics) · [Speed Insights](https://vercel.com/tusharxoxoxos-projects/dillonis-online/speed-insights) · [CDN requests](https://vercel.com/tusharxoxoxos-projects/dillonis-online/observability/cdn-requests) |
| Cloudflare Workers `dillonis-online-effect-ui.tusharxoxoxo.workers.dev` | Worker `dillonis-online-effect-ui`. [Workers dashboard](https://dash.cloudflare.com/?to=/:account/workers)                                                                                                                                                                                                                                     |
| Cloudflare Pages `dahiya.pages.dev`                                     | Pages project `dahiya`. Check it separately if the requested report includes this deployment. [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers)                                                                                                                                                                             |
| PostHog US Cloud                                                        | Project `548763`, named `Default project`. [PostHog project](https://us.posthog.com/project/548763)                                                                                                                                                                                                                                            |

## Vercel

Use a recent Vercel CLI with `metrics` and `api`. Run `vercel --version` and `vercel whoami` first. Version `66.6.0` worked using the existing CLI login. If the installed CLI lacks either command, replace `vercel` in the examples with `npm exec --yes --package=vercel@66.6.0 -- vercel`.

Run these examples from the repo root. Set `REPORT_START` and `REPORT_END` to the requested UTC timestamps if using a custom window.

```sh
REPORT_END=$(python3 -c 'from datetime import datetime, timezone; print(datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ"))')
REPORT_START=$(python3 -c 'from datetime import datetime, timedelta; import sys; print((datetime.fromisoformat(sys.argv[1].replace("Z", "+00:00")) - timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%SZ"))' "$REPORT_END")

vercel metrics schema vercel.analytics.page_view --scope tusharxoxoxos-projects
vercel metrics vercel.analytics.page_view.count \
  --scope tusharxoxoxos-projects --project dillonis-online \
  --environment production --since "$REPORT_START" --until "$REPORT_END" \
  --group-by country --json
```

Use the CLI summary for window totals and the time series for trends. Use `--aggregation unique/visitorId` for anonymous visitors. Run separate groupings for `requestPath`, `requestHostname`, `referrerHostname`, `deviceType`, `browserName`, and `osName`. An empty referrer means Vercel received no referrer for that record. Remove `--group-by` for an overall total because a visitor can appear in several rows. [Web Analytics CLI guide](https://vercel.com/docs/analytics/accessing-metrics-with-vercel-cli)

The public Web Analytics API can return pageviews and visitors in the same response. This example groups by country. Change `by=country` to another supported dimension for other breakdowns. Check the response's `query.since` and `query.until` for the effective dates. The linked `.vercel/project.json` supplies the project and team IDs. [Web Analytics API guide](https://vercel.com/docs/analytics/web-analytics-api)

```sh
VERCEL_PROJECT_ID=$(jq -er '.projectId' .vercel/project.json)
VERCEL_TEAM_ID=$(jq -er '.orgId' .vercel/project.json)
VERCEL_QUERY=$(jq -rn \
  --arg project "$VERCEL_PROJECT_ID" --arg team "$VERCEL_TEAM_ID" \
  --arg since "$REPORT_START" --arg until "$REPORT_END" \
  --arg filter "environment eq 'production'" \
  '"projectId=\($project | @uri)&teamId=\($team | @uri)&since=\($since | @uri)&until=\($until | @uri)&filter=\($filter | @uri)&by=country&limit=15"')

vercel api "/v1/query/web-analytics/visits/aggregate?$VERCEL_QUERY" \
  --scope tusharxoxoxos-projects --raw | jq '{query, data, error}'
```

For performance, check `vercel metrics schema vercel.speed_insights` and try the p75 metrics for LCP, INP, CLS, FCP, and TTFB. For hosting traffic, check `vercel.request.count` and the `vercel.request.fdt_*_bytes` metrics. On Nov 28, 2026, the CLI required Speed Insights Plus for p75 LCP and Observability Plus for request counts. Use the linked dashboards for available summaries when the CLI returns `payment_required`. Keep dashboard and CLI totals labeled by source if they differ after aligning dates and environment. [Vercel metrics](https://vercel.com/docs/cli/metrics)

## Cloudflare

Use the connected Cloudflare MCP. Discover the account with `GET /accounts` if needed. Confirm the Worker with `GET /accounts/{account_id}/workers/scripts`; for `dahiya.pages.dev`, confirm the Pages project with `GET /accounts/{account_id}/pages/projects`.

1. **Visitor analytics.** Call `GET /accounts/{account_id}/rum/site_info/list`. Return the relevant hostnames and their enabled status. If a matching site is enabled, pull visits, pageviews, country, top paths, referrers, browser and device mix, and Core Web Vitals from the [Cloudflare Web Analytics dashboard](https://dash.cloudflare.com/?to=/:account/web-analytics) or the account's GraphQL RUM data. The account listed no Web Analytics sites on Nov 28, 2026. Recheck on each report. [Cloudflare Web Analytics dimensions](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/)
2. **Worker requests.** Use the MCP to send the following read-only GraphQL query as `POST /graphql` with a JSON body containing `query` and `variables`. Give it the selected account ID as `accountTag`, `dillonis-online-effect-ui` as `scriptName`, and the report timestamps as `start` and `end`. [Cloudflare Workers metrics query](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/)

```graphql
query PortfolioWorkerMetrics(
	$accountTag: string!
	$scriptName: string!
	$start: Time!
	$end: Time!
) {
	viewer {
		accounts(filter: { accountTag: $accountTag }) {
			workersInvocationsAdaptive(
				limit: 1
				filter: {
					scriptName: $scriptName
					datetime_geq: $start
					datetime_lt: $end
				}
			) {
				sum {
					requests
					errors
				}
				quantiles {
					cpuTimeP50
					cpuTimeP99
				}
			}
		}
	}
}
```

Check the GraphQL `errors` field before reading the results. An empty invocation dataset means Cloudflare returned no rows for that Worker and period. Static assets can be served without running Worker code, so use browser analytics for visits. On Nov 28, 2026, the Worker query returned no rows while PostHog recorded views on its hostname. [Cloudflare static asset behavior](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

## PostHog

Use the `posthog` MCP. Confirm project `548763` with `projects-get`. In the MCP's CLI mode, `info execute-sql` shows the input schema and `call execute-sql` runs a HogQL query. If the server is missing on a new machine, add the official read-only endpoint and finish OAuth for the portfolio project. [PostHog Codex setup](https://posthog.com/docs/model-context-protocol/codex) · [Read-only MCP configuration](https://posthog.com/docs/model-context-protocol/faq#restricting-to-read-only-mcp-tools)

```sh
codex mcp list
# Add only if missing. The command can start the OAuth flow.
codex mcp add posthog --url 'https://mcp.posthog.com/mcp?readonly=true'
# If login is needed, request the scopes used for the portfolio report.
codex mcp login posthog --scopes 'openid,profile,email,introspection,project:read,organization:read,query:read,web_analytics:read'
```

Replace `REPORT_START` and `REPORT_END` in the query with UTC strings in `YYYY-MM-DD HH:MM:SS` format. Check which production hostnames are in scope. Include Vercel aliases only when they belong to the production deployment being reported.

```sql
SELECT
    properties.$host AS hostname,
    count() AS pageviews,
    count(DISTINCT distinct_id) AS anonymous_browser_ids,
    count(DISTINCT nullIf(properties.$session_id, '')) AS sessions
FROM events
WHERE event = '$pageview'
  AND timestamp >= toDateTime('REPORT_START', 'UTC')
  AND timestamp < toDateTime('REPORT_END', 'UTC')
  AND properties.$host IN (
      'tushar-6666.vercel.app',
      'dillonis-online-effect-ui.tusharxoxoxo.workers.dev',
      'dahiya.pages.dev'
  )
GROUP BY hostname
ORDER BY pageviews DESC
```

Use the same filter for totals, route counts, audience breakdowns, and trends. For totals across hosts, remove `hostname` from `SELECT` and remove `GROUP BY`. For other breakdowns, add the properties below to `SELECT` and `GROUP BY`. Return aggregate counts and keep individual IDs out of the report. [PostHog event properties](https://posthog.com/docs/product-analytics/person-properties)

| Report         | Grouping fields                                                               |
| -------------- | ----------------------------------------------------------------------------- |
| Pages          | `$pathname`                                                                   |
| Location       | `$geoip_country_name`, `$geoip_subdivision_1_name`, `$geoip_city_name`        |
| Traffic source | `$referring_domain`, `utm_source`, `utm_medium`, `utm_campaign` where present |
| Devices        | `$device_type`, `$browser`, `$os`                                             |
| Trend          | `toDate(timestamp)` for daily totals                                          |

The portfolio's [PostHog setup](src/posthog.ts) tracks pageviews on history changes. Check for configuration changes before reporting engagement. In the inspected setup, page-leave events, click autocapture, and session replay were disabled. Pageview sequences can show whether a session reached `/projects`. Project selection, outbound clicks, and contact clicks require their own events. Treat bounce rate and session duration as limited by the available events. [PostHog Web Analytics dashboard](https://posthog.com/docs/web-analytics/dashboard)

## What to return

- Give the date range, visitor or browser-ID counts, pageviews, and sessions where available. Show the deployment and provider for each number.
- Show top countries and any available city or region breakdown, along with top referrers, pages, and device mix. Include the performance sample size when available.
- Report CDN or Worker requests alongside errors or transfer when available. Keep the data source and its time window on each row.
- Say whether a query returned zero, returned no rows, lacked instrumentation, or was blocked by auth or plan. Label known deployment checks and any date or scope differences. Link the dashboards or API docs you used.
