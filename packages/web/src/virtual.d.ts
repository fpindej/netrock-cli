declare module 'virtual:template-assets' {
	export const templateAssets: import('../plugins/templates.ts').TemplateAssets;
}

declare module 'virtual:changelog' {
	const content: string;
	export default content;
}

declare module 'virtual:stats' {
	export const stats: import('../plugins/stats.ts').SiteStats;
}
