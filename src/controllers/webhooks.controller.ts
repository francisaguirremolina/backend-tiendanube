import { Logger, catchAsync } from 'conexa-core-server';
import { Request, Response } from 'express';
import httpStatus from 'http-status';
import config from '../config/config';
import { numberStatusOCA, statusNotConsidered } from '../const/empties';
import ApiError from '../lib/ApiError';
import { createOrderByTN } from '../lib/orders';
import { getRatesService } from '../services/oca.service';
import { getOrderShipmentNumber } from '../services/order.service';
import { fulfillEvent } from '../services/tiendanube.service';
import { serviceTrackingWebhook } from '../services/trackingWebhook.service';
import { getUser } from '../services/user.service';

const orderTiendanube = catchAsync(async (req: Request, res: Response) => {
	const { store_id, event, id } = req.body;
	Logger.debug(`---------REQUEST-CREATE-ORDER----------${JSON.stringify(req.body)}`);
	const orderCreated = await createOrderByTN(store_id, id, event);
	Logger.debug(`---------RESPONSE-CREATE-ORDER----------${JSON.stringify(orderCreated)}`);
	res.status(httpStatus.OK).json(orderCreated);
});

const getRates = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { destination, items } = req.body;
	Logger.debug(`---------REQUEST-GET-RATES---------- store_id: ${userId}, ${JSON.stringify(req.body)}`);
	const user = await getUser(userId as string);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, `User ${userId} not found`);

	const rates = await getRatesService(user, destination, items);
	Logger.debug(`---------RESPONSE-GET-RATES---------- store_id: ${userId}, ${JSON.stringify(rates)}`);
	res.status(httpStatus.OK).json({
		success: true,
		message: 'Cotización obtenido correctamente.',
		rates
	});
});

const webhooksOCA = catchAsync(async (req: Request, res: Response) => {
	const { nroEnvio, idEstado, estado, fecha } = req.body;

	if (config.trackingWebhook) await serviceTrackingWebhook(nroEnvio);

	if (!numberStatusOCA.includes(idEstado)) res.status(httpStatus.OK).json({ message: `Status ${idEstado} not considered` });

	const order = await getOrderShipmentNumber(nroEnvio);
	if (!order) {
		const message = `Order ${nroEnvio} not found`;
		Logger.warn(message);
		return res.status(httpStatus.NOT_FOUND).json({ message });
	}

	order.entryDate = fecha;
	order.descriptionStatus = estado;
	order.trackingStatus = idEstado;
	order.shipmentStatusTrace.push({
		status: idEstado,
		description: estado,
		date: new Date()
	});
	await order.save();
	const user = await getUser(order.userId as string);

	if (!statusNotConsidered.includes(idEstado)) {
		await fulfillEvent(user!, order);
	}

	return res.status(httpStatus.OK).json({
		message: `Status ${nroEnvio} successfully updated`
	});
});

export default {
	orderTiendanube,
	getRates,
	webhooksOCA
};
