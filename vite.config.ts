import { plugin } from '@effect/ui/html/HtmlServerVite';
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: 'static',
	plugins: [plugin({ entry: '/src/server.ts' })]
});
