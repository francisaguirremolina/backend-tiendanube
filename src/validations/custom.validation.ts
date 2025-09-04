import { Joi } from 'conexa-core-server';

// eslint-disable-next-line prefer-regex-literals
export const PHONE_REGEX = new RegExp(/^(\+\d{1,2}\s)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/);

export const objectId = (value: string, helpers: Joi.CustomHelpers) => {
	if (!value.match(/^[0-9a-fA-F]{24}$/)) {
		return helpers.message({ custom: '"{{#label}}" must be a valid mongo id' });
	}
	return value;
};

export const password = (value: string, helpers: Joi.CustomHelpers) => {
	if (value.length < 8) {
		return helpers.message({ custom: 'password must be at least 8 characters' });
	}
	if (!value.match(/\d/) || !value.match(/[a-zA-Z]/)) {
		return helpers.message({ custom: 'password must contain at least 1 letter and 1 number' });
	}
	return value;
};

export const phoneNumber = (value: string, helpers: Joi.CustomHelpers) => {
	if (!value.match(PHONE_REGEX)) {
		return helpers.message({ custom: '"{{#label}}" must be a valid phone number' });
	}
	return value;
};
