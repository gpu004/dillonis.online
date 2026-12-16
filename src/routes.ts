import { Route } from '@effect/ui';
import { homePath, projectsPath } from './menu-data';

export const SiteRoute = Route.union({
	Home: Route.make(homePath),
	Projects: Route.make(projectsPath),
	NotFound: Route.make('/*')
});
