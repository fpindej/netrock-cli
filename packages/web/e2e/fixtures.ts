export const routes = [
	{ name: 'home', path: '/', html: true },
	{ name: 'faq', path: '/faq', html: true },
	{ name: 'why', path: '/why', html: true },
	{ name: 'changelog', path: '/changelog', html: true },
	{ name: 'changelog-xml', path: '/changelog.xml', html: false },
	{ name: 'not-found', path: '/no/such/page', html: true }
];

export const viewports = [
	{ width: 320, height: 568 },
	{ width: 375, height: 667 },
	{ width: 667, height: 375 },
	{ width: 768, height: 1024 },
	{ width: 1024, height: 768 },
	{ width: 1280, height: 720 },
	{ width: 1920, height: 1080 },
	{ width: 2560, height: 1440 }
];
