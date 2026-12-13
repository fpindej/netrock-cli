// Client-safe config only. For server config, import directly from '$lib/config/server'
export { LANGUAGE_METADATA } from './i18n';
// @feature admin
export {
	routes,
	adminRoutes,
	getAdminSections,
	getAdminSectionLanding,
	type AdminRouteKey
} from './routes';
// @end
// @feature !admin
export { routes } from './routes';
// @end
