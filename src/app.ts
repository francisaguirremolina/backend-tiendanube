import express, { Request, RequestHandler, Response } from 'express';
import helmet from 'helmet';
import xss from 'xss-clean';
import ExpressMongoSanitize from 'express-mongo-sanitize';
import compression from 'compression';
import cors from 'cors';
import httpStatus from 'http-status';
import { configure, HttpLogger, internalInterceptor } from 'conexa-core-server';
import { setAppConfig } from 'tiendanube-sdk';
import { configureEcommerce, OcaTypes, setConfigPdfDownload } from 'oca-package';
import config from './config/config';
import { errorConverter, errorHandler } from './middlewares/error.middleware';
import routes from './routes/index.routes';
import ApiError from './lib/ApiError';
import { ConfigPDFDownload } from './const/conexa.utils';

const { clientId, clientSecret } = config.tiendanube.auth;

// Initialize Conexa Core Server
configure({
	env: config.env,
	securityBypass: true,
	secretKey: config.cryptojsKey,
	privateKey: config.cryptojsKey,
	debug: config.env !== 'production'
});

// Initialize Tiendanube SDK
setAppConfig({
	clientId,
	clientSecret,
	appName: 'OCA',
	debug: config.env !== 'production'
});

// OCA
configureEcommerce(OcaTypes.Ecommerce.TIENDANUBE);
setConfigPdfDownload(ConfigPDFDownload, internalInterceptor);

const app = express();
const basePath = new URL(config.api.url).pathname.replace(/\/$/, '');

// set security HTTP headers
app.use(helmet());

// enable cors
app.use(cors() as unknown as RequestHandler);
app.options('*', cors() as unknown as RequestHandler);

// parse json request body
app.use(express.json({ limit: '50mb' }));

// parse urlencoded request body
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// sanitize request data
app.use(xss());
app.use(ExpressMongoSanitize());

// gzip compression
app.use(compression() as unknown as RequestHandler);

// Health Check
['/', '/health', '/health-check', '/healthcheck'].forEach((route) => {
	const handler = (_req: Request, res: Response) => {
		res.status(200).json({
			status: 'UP',
			timestamp: new Date().toISOString(),
			uptime: process.uptime(),
			message: 'The Service Oca Vtex is healthy'
		});
	};
	app.get(route, handler);
	if (basePath !== '') app.get(`${basePath}${route}`, handler);
});

if (config.env !== 'test') {
	app.use(HttpLogger.successHandler);
	app.use(HttpLogger.errorHandler);
}

app.use(basePath || '/', routes);

// v1 api routes
app.use(`/api/${config.apiVersion}`, routes);

// Expose public folder
app.use('/public', express.static('src/public'));

// send back a 404 error for any unknown api request
app.use((_req, _res, next) => {
	next(new ApiError(httpStatus.NOT_FOUND, 'Not found'));
});

// convert error to ApiError, if needed
app.use(errorConverter);

// handle error
app.use(errorHandler);

export default app;
