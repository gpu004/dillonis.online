import { flavors } from '@catppuccin/palette';
import defaultTheme from 'tailwindcss/defaultTheme.js';
import plugin from 'tailwindcss/plugin.js';

/** @param {import('@catppuccin/palette').CatppuccinFlavor} flavor */
function colorVariables({ colors }) {
	return Object.fromEntries(
		Object.entries(colors).map(
			([
				name,
				{
					rgb: { r, g, b }
				}
			]) => [`--ctp-${name}`, `${r} ${g} ${b}`]
		)
	);
}
/** @type {import('tailwindcss').Config} */
const config = {
	content: ['./src/**/*.ts'],
	theme: {
		extend: {
			colors: {
				...Object.fromEntries(
					Object.keys(flavors.latte.colors).map((name) => [
						`ctp-${name}`,
						`rgb(var(--ctp-${name}) / <alpha-value>)`
					])
				),
				'mode-color': 'rgb(var(--mode-color) / <alpha-value>)',
				'mode-foreground': 'var(--mode-foreground)'
			},
			fontFamily: {
				mono: ['JetBrains Mono', ...defaultTheme.fontFamily.mono]
			}
		}
	},
	plugins: [
		plugin((api) => {
			api.addBase({
				':root': colorVariables(flavors.latte),
				'@media (prefers-color-scheme: dark)': {
					':root': colorVariables(flavors.macchiato)
				}
			});
		})
	]
};

export default config;
