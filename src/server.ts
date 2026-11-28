import { layerHttp } from '@effect/ui/html/HtmlServerHttp';
import { document } from 'virtual:@effect/ui/document';
import { App } from './app';
import { homePath, projectsPath, SiteRoute } from './routes';

export default layerHttp(App, { routes: SiteRoute, document });

export const prerender = [homePath, projectsPath, '/404'];
