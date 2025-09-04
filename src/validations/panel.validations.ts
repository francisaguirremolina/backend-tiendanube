import { Joi } from 'conexa-core-server';

const getOrders = {
	query: Joi.object().keys({
		userId: Joi.string().required(),
		limit: Joi.string(),
		offset: Joi.string(),
		from: Joi.string(),
		sort: Joi.string(),
		dateFrom: Joi.string(),
		dateTo: Joi.string(),
		status: Joi.string(),
		delivery: Joi.string(),
		tag: Joi.string()
	})
};

const getOrder = {
	query: Joi.object().keys({
		userId: Joi.string().required(),
		orderId: Joi.string().required()
	})
};

const editOrder = {
	query: Joi.object().keys({
		userId: Joi.string().required(),
		orderId: Joi.string().required()
	})
};

const statusOrder = {
	query: Joi.object().keys({
		userId: Joi.string().required(),
		orderId: Joi.string().required()
	})
};

const cancelOrders = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	}),

	body: Joi.object().keys({
		orderId: Joi.string().required()
	})
};

const createOrders = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	}),

	body: Joi.object().keys({
		orderIds: Joi.array().required()
	})
};

const createOrder = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	}),

	body: Joi.object().keys({
		orderId: Joi.string().required()
	})
};

const receipt = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const account = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const print = {
	query: Joi.object().keys({
		userId: Joi.string().required()
	})
};

const authenticate = {
	body: Joi.object().keys({
		accountNumber: Joi.string().required(),
		password: Joi.string().required(),
		email: Joi.string().required()
	})
};

export default {
	getOrders,
	getOrder,
	editOrder,
	cancelOrders,
	createOrders,
	createOrder,
	statusOrder,
	receipt,
	account,
	authenticate,
	print
};
