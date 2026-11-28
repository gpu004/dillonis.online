import { plugin } from '@effect/ui/html/HtmlServerVite';
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: 'static',
	define: {
		'import.meta.env.VERCEL_ENV': JSON.stringify(process.env.VERCEL_ENV ?? '')
	},
	plugins: [plugin({ entry: '/src/server.ts' })]
});
