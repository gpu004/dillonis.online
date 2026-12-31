import { Route } from '@effect/ui';
import { Schema } from 'effect';
import {
	blogPath,
	designPath,
	homePath,
	linksPath,
	projectsPath,
	storyPath
} from './menu-data';

export const SiteRoute = Route.union({
	Home: Route.make(homePath),
	Links: Route.make(linksPath),
	Projects: Route.make(projectsPath),
	Story: Route.make(storyPath),
	Blog: Route.make(blogPath),
	Post: Route.make(`${blogPath}/:slug`, { params: { slug: Schema.String } }),
	Design: Route.make(designPath),
	NotFound: Route.make('/*')
});
