import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
	extends: [cloudflare],
	categories: { correctness: 'error' },
	env: cloudflare.env,
	ignorePatterns: [
		...cloudflare.ignorePatterns,
		'.claude',
		'.svelte-kit',
		'build',
		'dist',
		'.output',
		'.vercel'
	],
	overrides: [
		{
			files: ['*.config.js'],
			rules: {
				'typescript/no-unsafe-argument': 'error',
				'typescript/no-unsafe-assignment': 'error',
				'typescript/no-unsafe-call': 'error',
				'typescript/no-unsafe-member-access': 'error',
				'typescript/no-unsafe-return': 'error'
			}
		},
		{
			files: ['.agents/skills/verify-dillonis-online/verify.cjs'],
			rules: {
				'typescript/no-require-imports': 'off',
				'no-console': 'off',
				'unicorn/prefer-top-level-await': 'off'
			}
		}
	]
});
