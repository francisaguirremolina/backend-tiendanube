import { Joi } from 'conexa-core-server';

const trackingWebhook = {
	body: Joi.object().keys({
		isDetailAvailable: Joi.boolean().required(),
		dateFrom: Joi.string(),
		dateTo: Joi.string()
	})
};

const merchant = {
	body: Joi.object().keys({
		userIds: Joi.array().items(Joi.string().required()),
		emails: Joi.array().items(Joi.string().email())
	})
};

export default {
	trackingWebhook,
	merchant
};
