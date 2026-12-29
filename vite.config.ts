import { plugin } from '@effect/ui/html/HtmlServerVite';
import { markdown } from '@effect/ui/html/MarkdownVite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { Frontmatter } from './src/frontmatter.ts';

export default defineConfig({
	publicDir: 'static',
	plugins: [
		tailwindcss(),
		markdown({ frontmatter: Frontmatter }),
		plugin({ entry: '/src/server.ts' })
	]
});
