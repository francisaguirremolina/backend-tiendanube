import express, { Router } from 'express';
import { decryptRequestMiddleware, internalMiddleware } from 'conexa-core-server';
import { RequestHandler } from 'express-serve-static-core';
import config from '../config/config';
import authRoute from './auth.routes';
import onboardingRoute from './onboarding.routes';
import webhooksRoute from './webhooks.routes';
import panelRoute from './panel.routes';
import docsRoute from './docs.routes';
import reportsRoute from './reports.routes';
import pdfRoute from './pdf.route';

const router = express.Router();

interface IRoute {
	path: string;
	route: Router;
	security?: boolean;
	internalMiddleware?: boolean;
}

const defaultIRoute: IRoute[] = [
	{
		path: '/auth',
		route: authRoute
	},
	{
		path: '/onboarding',
		route: onboardingRoute,
		security: true
	},
	{
		path: '/webhooks',
		route: webhooksRoute
	},
	{
		path: '/panel',
		route: panelRoute
	},
	{
		path: '/reports',
		route: reportsRoute
	},
	{
		path: `/pdf/service`,
		route: pdfRoute,
		internalMiddleware: true
	}
];

const devIRoute: IRoute[] = [
	// IRoute available only in development mode
	{
		path: '/docs',
		route: docsRoute
	}
];

defaultIRoute.forEach((route) => {
	const middlewaresToApply: RequestHandler[] = [];

	if (route.security) middlewaresToApply.push(decryptRequestMiddleware);
	if (route.internalMiddleware) middlewaresToApply.push(internalMiddleware);

	router.use(route.path, middlewaresToApply, route.route);
});

/* istanbul ignore next */
if (config.env === 'development') {
	devIRoute.forEach((route) => {
		router.use(route.path, route.route);
	});
}

export default router;
