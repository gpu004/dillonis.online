import { Route } from '@effect/ui';

export const SiteRoute = Route.union({
	Home: Route.make('/'),
	Projects: Route.make('/projects'),
	NotFound: Route.make('/*')
});

export const homePath = SiteRoute.print(SiteRoute.Home());
export const projectsPath = SiteRoute.print(SiteRoute.Projects());
