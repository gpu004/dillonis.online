import { plugin } from '@effect/ui/html/HtmlServerVite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: 'static',
	plugins: [tailwindcss(), plugin({ entry: '/src/server.ts' })]
});
