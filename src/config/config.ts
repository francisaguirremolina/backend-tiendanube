import { Joi } from 'conexa-core-server';
import 'dotenv/config';

const envVarsSchema = Joi.object()
	.keys({
		NODE_ENV: Joi.string().valid('production', 'development', 'test').required(),
		PORT: Joi.number().default(3000),
		MONGODB_URL: Joi.string().required().description('Mongo DB url'),
		API_URL: Joi.string().required().description('API url'),
		FRONTEND_URL: Joi.string().required().description('Frontend url'),
		CRYPTOJS_SECRET_KEY: Joi.string().required().description('CryptoJS key'),
		IS_TRACKING_WEBHOOK_AVAILABLE: Joi.boolean().required().description('Tracking Webhook'),

		// OCA
		TOKEN_HEADER: Joi.string().required().description('Token header key'),
		// Reports
		REPORTS_TOKEN_HEADER: Joi.string().required().description('Reports Token header key'),
		// Tiendanube
		TIENDANUBE_AUTH_URL: Joi.string().required().description('Tiendanube Auth URL'),
		TIENDANUBE_API_URL: Joi.string().required().description('Tiendanube API URL'),
		TIENDANUBE_CLIENT_ID: Joi.string().required().description('Tiendanube Client ID'),
		TIENDANUBE_CLIENT_SECRET: Joi.string().required().description('Tiendanube Client Secret'),

		// ApiEmail
		RECIPIENT_EMAIL: Joi.string().required().description('Recipient email'),
		// force prod oca api
		OCA_FORCE_PROD: Joi.string().required().description('Boolean to choose url')
	})
	.unknown();

const { value: envVars, error } = envVarsSchema.prefs({ errors: { label: 'key' } }).validate(process.env);

if (error) {
	throw new Error(`Config validation error: ${error.message}`);
}

const config = {
	apiVersion: 'v1',
	env: envVars.NODE_ENV,
	port: envVars.PORT,
	cryptojsKey: envVars.CRYPTOJS_SECRET_KEY,
	tokenHeader: envVars.TOKEN_HEADER,
	reportTokenHeader: envVars.REPORTS_TOKEN_HEADER,
	trackingWebhook: envVars.IS_TRACKING_WEBHOOK_AVAILABLE,
	mongoose: {
		url: envVars.MONGODB_URL + (envVars.NODE_ENV === 'test' ? '-test' : ''),
		options: {
			useCreateIndex: true,
			useNewUrlParser: true,
			useUnifiedTopology: true
		}
	},
	api: {
		url: envVars.API_URL
	},
	frontend: {
		url: envVars.FRONTEND_URL
	},

	tiendanube: {
		auth: {
			url: envVars.TIENDANUBE_AUTH_URL,
			clientId: envVars.TIENDANUBE_CLIENT_ID,
			clientSecret: envVars.TIENDANUBE_CLIENT_SECRET
		},
		api: {
			url: envVars.TIENDANUBE_API_URL
		}
	},
	oca: {
		forceProd: envVars.OCA_FORCE_PROD
	},
	apiemail: {
		recipientEmail: envVars.RECIPIENT_EMAIL
	}
};

export default config;
