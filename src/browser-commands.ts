import { Command, Component } from '@effect/ui';
import { Effect, Schema } from 'effect';

export const OpenLink = Command.make(
	'OpenLink',
	{ args: { href: Schema.String } },
	({ href }) =>
		Effect.sync(() => window.open(href, '_blank', 'noopener,noreferrer')).pipe(
			Effect.as(Component.noop)
		)
);
