import { Joi } from 'conexa-core-server';

const initialState = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const getOperationals = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const nearbyStore = {
	query: Joi.object().keys({
		userId: Joi.string().required(),
		postalCode: Joi.string().required()
	})
};

const authenticate = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	}),

	body: Joi.object().keys({
		accountNumber: Joi.string().required(),
		password: Joi.string().required(),
		email: Joi.string().required()
	})
};

const editMerchant = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	}),

	body: Joi.object().keys({
		printReceipt: Joi.boolean(),
		dispatchSettings: Joi.object(),
		shippingSettings: Joi.object(),
		remitter: Joi.object()
	})
};

const createShipping = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const register = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

export default {
	initialState,
	authenticate,
	nearbyStore,
	editMerchant,
	createShipping,
	register,
	getOperationals
};
