import { Logger } from 'conexa-core-server';
import { TiendanubeSDK } from 'tiendanube-sdk';
import { Webhook } from 'tiendanube-sdk/dist/@types/tiendanube.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { FilterOpeationals, UserIDoc } from '../interfaces/user.interfaces';
import config from '../config/config';
import { getUser } from './user.service';
import { statusMapOCA, descriptionStatusOCA, ShippingConst } from '../const/empties';

/**
 * Verify if user is suscribed to created order webhook and suscribe it if not
 * @param user {UserIDoc} TiendaNube user
 *
 * @returns {Promise<void>}
 */

export const suscribeWebhooks = async (user: UserIDoc): Promise<void> => {
	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);

	const webhooks = await Tiendanube.Webhook.getWebhooks();

	// Verify if user is suscribed to paid order webhook and unsuscribe it if it is
	const paidWebhook: Webhook | undefined = webhooks.find((webhook: Webhook) => webhook.event === 'order/paid');
	if (paidWebhook) {
		Tiendanube.Webhook.unsubscribeWebhook(String(paidWebhook.id));
	}

	// Verify if user is suscribed to created order webhook and suscribe it if not
	const createdWebhook = webhooks.find((webhook: Webhook) => webhook.event === 'order/created');
	if (!createdWebhook) {
		await Tiendanube.Webhook.subscribeWebhook('order/created', `${config.api.url}/api/v1/webhooks/tiendanube`);
		Logger.info(`@@@ subscribe webhooks TN ${user.userId}@@@`);
	}
};

export const deleteWebhooks = async (user: UserIDoc) => {
	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);
	const webhooks = await Tiendanube.Webhook.getWebhooks();

	const webhookIds = webhooks.map((webhook: any) => webhook.id);

	const promises = webhookIds.map((webhookId: string) => Tiendanube.Webhook.unsubscribeWebhook(webhookId));
	await Promise.all(promises);

	Logger.info(`Webhooks deleted for user ${user.userId}`);
};

export const createShippingService = async (userId: string, carrierOptions: FilterOpeationals[]) => {
	const user = await getUser(userId);
	if (!user) throw new Error('User not found');

	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);

	const shippingCarrier = await Tiendanube.Shipping.createShippingCarrier(
		'OCA',
		`${config.api.url}/api/v1/webhooks/rates?userId=${userId}`,
		'ship,pickup'
	);
	user.carrierId = shippingCarrier.id;
	await user.save();
	// eslint-disable-next-line no-restricted-syntax
	for await (const option of carrierOptions) {
		await Tiendanube.Shipping.createShippingCarrierOption(
			shippingCarrier.id,
			option.key,
			ShippingConst[option.key as keyof typeof ShippingConst],
			false
		);
	}
	Logger.info(`Shipping service created for user ${user.userId}`);
};

export const migrateShippingService = async (user: UserIDoc, carrierOptions: FilterOpeationals[]) => {
	if (!user) throw new Error('User is mandatory');

	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);
	// eslint-disable-next-line no-restricted-syntax
	for await (const option of carrierOptions) {
		const createShippingResult = await Tiendanube.Shipping.createShippingCarrierOption(
			user.carrierId,
			option.key,
			ShippingConst[option.key as keyof typeof ShippingConst],
			false
		);
		if (createShippingResult) {
			Logger.info(`Shipping service created for user ${user.userId}`);
			return true;
		}
	}
	return false;
};

export const deleteShippingService = async (userId: string) => {
	const user = await getUser(userId);
	if (!user) throw new Error('User not found');

	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);
	const carrierId = `${user.carrierId}`;
	const shippingCarrierOptions = await Tiendanube.Shipping.getShippingCarrierOptions(carrierId);
	// eslint-disable-next-line no-restricted-syntax
	for await (const option of shippingCarrierOptions) {
		await Tiendanube.Shipping.deleteShippingCarrierOption(carrierId, `${option.id}`);
	}
	await Tiendanube.Shipping.deleteShippingCarrier(carrierId);
	Logger.info(`Shipping service deleted for user ${user.userId}`);
};

export const fulfillEvent = async (user: UserIDoc, order: OrderDoc) => {
	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);
	const statusTN = statusMapOCA[order.trackingStatus as keyof typeof statusMapOCA].split('-')[1];
	const descriptionStatus = order.trackingStatus !== '13' ? descriptionStatusOCA[statusTN as keyof typeof descriptionStatusOCA] : 'Envío cancelado';

	await Tiendanube.Shipping.setFulfillEvent(order.orderId, {
		status: statusTN,
		description: descriptionStatus,
		estimated_delivery_at: order.entryDate
	});
};

export const fulfillOrder = async (user: UserIDoc, order: OrderDoc, trackingUrl: string) => {
	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);
	await Tiendanube.Shipping.fulfillOrder(order.orderId, order.shipmentNumber, trackingUrl);
};
