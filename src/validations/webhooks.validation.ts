import { Joi } from 'conexa-core-server';

const orderTiendanube = {
	body: Joi.object().keys({
		id: Joi.number().required(),
		store_id: Joi.number().required(),
		event: Joi.string().required()
	})
};

const webhooksOCA = {
	body: Joi.object().keys({
		nroDocCliente: Joi.string(),
		nroEnvio: Joi.string().required(),
		idEstado: Joi.string().required(),
		estado: Joi.string().required(),
		idMotivo: Joi.any(),
		motivo: Joi.any(),
		fecha: Joi.string().required(),
		latitud: Joi.number(),
		longitud: Joi.number(),
		sucursal: Joi.any(),
		datosReceptor: Joi.any()
	})
};

export default {
	orderTiendanube,
	webhooksOCA
};
