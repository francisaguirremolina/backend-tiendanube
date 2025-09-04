import { Joi } from 'conexa-core-server';

const auth = {
	query: Joi.object().keys({
		code: Joi.string().required()
	})
};

export default auth;
