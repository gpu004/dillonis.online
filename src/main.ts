import type { Renderer } from '@effect/ui';
import { Router } from '@effect/ui';
import { BrowserRouter, HtmlHydrate } from '@effect/ui/html';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { Effect, Layer, Schema } from 'effect';
import { App } from './app';
import { SiteRoute } from './routes';
import './app.css';

const HydrationState = Schema.fromJsonString(
	Schema.StructWithRest(
		Schema.Struct({
			'~deferred': Schema.optionalKey(Schema.Array(Schema.String)),
			'~reported': Schema.optionalKey(
				Schema.Record(Schema.String, Schema.Unknown)
			),
			'~static': Schema.optionalKey(Schema.Boolean),
			'~key': Schema.optionalKey(Schema.String)
		}),
		[Schema.Record(Schema.String, Schema.Unknown)]
	)
) satisfies Schema.Decoder<Renderer.State>;

const container = document.getElementById('app');
const state = document.getElementById('state')?.textContent;

if (container && state) {
	HtmlHydrate.hydrate(
		App,
		Router.props(SiteRoute),
		container,
		Schema.decodeSync(HydrationState)(state)
	).pipe(
		Layer.provide(BrowserRouter.layer({ routes: SiteRoute })),
		Layer.launch,
		Effect.runFork
	);
}

if (import.meta.env.VITE_VERCEL_ENV) {
	inject({ mode: 'production' });
	injectSpeedInsights();
}
