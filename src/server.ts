import { layerHttp } from '@effect/ui/html/HtmlServerHttp';
import { document } from 'virtual:@effect/ui/document';
import { App } from './app';
import {
	blogPath,
	designPath,
	homePath,
	linksPath,
	projectsPath,
	storyPath
} from './menu-data';
import { postPath, posts } from './posts';
import { SiteRoute } from './routes';

const staticDocument: typeof document = (rendered) =>
	document(rendered).replace(
		/<script type="application\/json" id="state">[\s\S]*?<\/script>/,
		''
	);

export default layerHttp(App, {
	routes: SiteRoute,
	document: staticDocument
});

export const prerender = [
	homePath,
	linksPath,
	projectsPath,
	storyPath,
	blogPath,
	...posts.map(postPath),
	designPath,
	'/404'
];
