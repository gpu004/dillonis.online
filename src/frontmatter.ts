import { Schema } from 'effect';

/** The block between `---` lines at the top of each post. */
export const Frontmatter = Schema.Struct({
	title: Schema.NonEmptyString,
	/** YYYY-MM-DD */
	date: Schema.String.check(
		Schema.makeFilter(
			(date: string) =>
				(/^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date))) ||
				`Expected a date such as 2026-12-29, got "${date}"`
		)
	),
	description: Schema.optionalKey(Schema.String)
});
