import { Logger } from 'conexa-core-server';
import { IMailOptionsNodemailer } from 'oca-package/dist/interface/oca.interface';
import { TiendanubeSDK } from 'tiendanube-sdk';
import config from '../config/config';
import { UserI } from '../interfaces';
import { CallbackFunction, IColumnsConfig, IOthersModels } from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { getAndSendReports } from '../services/oca.service';
import { getOrdersByUsers } from '../services/order.service';
import { getUsers } from '../services/user.service';

const dateFormaterDDMMAA = (): string => {
	const today = new Date();

	const day = today.getDate();
	const month = today.getMonth() + 1;
	const year = today.getFullYear();

	const dayFormated = day < 10 ? `0${day}` : day;
	const monthFormated = month < 10 ? `0${month}` : month;
	const yearFormated = year.toString().slice(-2);

	return `${dayFormated}.${monthFormated}.${yearFormated}`;
};

const filterOrders = (userId: string, orders: OrderDoc[], status: string | string[]): [] | OrderDoc[] =>
	orders.filter((order) => (order.trackingStatus === status || status.includes(order.trackingStatus)) && order.userId === userId);

const lastOrderCreated = (orders: OrderDoc[]): OrderDoc | null => {
	let lastOrder = orders[0];

	for (const order of orders) {
		const actualDate = new Date(order.orderData.created_at);
		if (!lastOrder?.orderData?.created_at) {
			lastOrder = order;
		}
		const lastDate = new Date(lastOrder?.orderData.created_at);
		if (actualDate > lastDate) {
			lastOrder = order;
		}
	}

	return lastOrder || null;
};

// CALLBACKS
const orderCreatedCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	return filterOrders(user.userId, orders, '1').length;
};

const orderPendingCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	return filterOrders(user.userId, orders, '0').length;
};

const orderCancelCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	return orders.filter((order) => (order.trackingStatus === '12' || order.trackingStatus === '13') && order.userId === user.userId).length;
};

const orderOnRuteCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	return filterOrders(user.userId, orders, ['3', '4', '5', '6', '8', '9']).length;
};

const orderDeliveredCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	return filterOrders(user.userId, orders, '10').length;
};

const lastOrderCreatedCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	const ordersCreated = filterOrders(user.userId, orders, '1');

	if (!ordersCreated.length) return 'Sin ordenes creadas';

	const lastOrder = lastOrderCreated(ordersCreated);

	return lastOrder?.orderData.created_at || 'Sin fecha de ultima orden';
};

const numberLastOrderCreatedCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';

	const ordersCreated = filterOrders(user.userId, orders, '1');

	if (!ordersCreated.length) return 'Sin ordenes creadas';

	const lastOrder = lastOrderCreated(ordersCreated);

	return lastOrder?.orderId || 'Sin ID de ultima orden';
};

const orderCountCallback: CallbackFunction = (user: UserI.UserIDoc, othersModel?: IOthersModels[]): number | string => {
	if (!othersModel) return 'Error: Sin modelo de ordenes';

	const orders: OrderDoc[] = othersModel.find((model) => model.name == 'orders')?.data;
	if (!orders) return 'Error: Sin modelo de ordenes';
	return orders.filter((order) => order.userId == user.userId).length;
};

const webhookCallback: CallbackFunction = async (user: UserI.UserIDoc): Promise<string> => {
	const { userId, accessToken } = user;
	if (!userId || !accessToken) return 'Error: Sin ID de usuario o access token';
	try {
		const Tiendanube = new TiendanubeSDK(userId, accessToken);
		const webhookTN = await Tiendanube.Webhook.getWebhooks();
		return webhookTN.length ? JSON.stringify(`${webhookTN[0]?.event}-${webhookTN[0]?.url}`) : '';
	} catch (error) {
		return 'Token invalido o vencido';
	}
};

export const columnsConfig: IColumnsConfig[] = [
	{
		columnName: 'ID de usuario',
		dbPropertyName: 'userId',
		defaultValue: 'Sin ID de usuario'
	},
	{
		columnName: 'Tienda',
		dbPropertyName: 'storeData.name.es',
		defaultValue: 'Sin nombre de tienda'
	},
	{
		columnName: 'URL',
		dbPropertyName: 'storeData.url_with_protocol',
		defaultValue: 'Sin URL'
	},
	{
		columnName: 'Email',
		dbPropertyName: 'storeData.email',
		defaultValue: 'Sin email'
	},
	{
		columnName: 'Numero de cuenta OCA',
		dbPropertyName: 'accountNumberOca',
		defaultValue: 'Sin numero de cuenta OCA'
	},
	{
		columnName: 'Tipo de envio por defecto',
		dbPropertyName: 'dispatchSettings.defaultDispatchType',
		defaultValue: 'Sin tipo de envio por defecto'
	},
	{
		columnName: 'Envio puerta a puerta',
		dbPropertyName: 'shippingSettings.doorToDoor',
		defaultValue: 'Sin envio puerta a puerta'
	},
	{
		columnName: 'Envio puerta a sucursal',
		dbPropertyName: 'shippingSettings.doorToStore',
		defaultValue: 'Sin envio puerta a sucursal'
	},
	{
		columnName: 'Envio sucursal a puerta',
		dbPropertyName: 'shippingSettings.storeToDoor',
		defaultValue: 'Sin envio sucursal a puerta'
	},
	{
		columnName: 'Envio sucursal a sucursal',
		dbPropertyName: 'shippingSettings.storeToStore',
		defaultValue: 'Sin envio sucursal a sucursal'
	},
	{
		columnName: 'Nombre de usuario',
		dbPropertyName: 'username',
		defaultValue: 'Sin nombre de usuario'
	},
	{
		columnName: 'Cuit',
		dbPropertyName: 'cuit',
		defaultValue: 'Sin Cuit'
	},
	{
		columnName: 'ID de carrier',
		dbPropertyName: 'carrierId',
		defaultValue: 'Sin ID de carrier'
	},
	{
		columnName: 'Webhook',
		dbPropertyName: 'webhook',
		defaultValue: 'Sin webhook',
		callbackValues: webhookCallback
	},
	{
		columnName: 'Sucursal por defecto',
		dbPropertyName: 'dispatchSettings.defaultStoreId',
		defaultValue: 'Sin sucursal por defecto'
	},
	{
		columnName: 'Calle',
		dbPropertyName: 'shippingAddress.address.street',
		defaultValue: 'Sin calle'
	},
	{
		columnName: 'Numero de calle',
		dbPropertyName: 'shippingAddress.address.number',
		defaultValue: 'Sin numero de calle'
	},
	{
		columnName: 'Codigo postal',
		dbPropertyName: 'shippingAddress.address.postalCode',
		defaultValue: 'Sin codigo postal'
	},
	{
		columnName: 'Localidad',
		dbPropertyName: 'shippingAddress.address.locality',
		defaultValue: 'Sin localidad'
	},
	{
		columnName: 'Provincia',
		dbPropertyName: 'shippingAddress.address.province',
		defaultValue: 'Sin provincia'
	},
	{
		columnName: 'Fecha de creacion',
		dbPropertyName: 'createdAt',
		defaultValue: 'Sin fecha de creacion'
	},
	{
		columnName: 'Cant. de ordenes',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderCountCallback
	},
	{
		columnName: 'Fecha de ultima orden',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: lastOrderCreatedCallback
	},
	{
		columnName: 'Ultima orden',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: numberLastOrderCreatedCallback
	},
	{
		columnName: 'Ordenes creadas',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderCreatedCountCallback
	},
	{
		columnName: 'Ordenes pendientes',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderPendingCountCallback
	},
	{
		columnName: 'Ordenes en ruta',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderOnRuteCountCallback
	},
	{
		columnName: 'Ordenes entregadas',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderDeliveredCountCallback
	},
	{
		columnName: 'Ordenes canceladas',
		dbPropertyName: '',
		defaultValue: '0',
		callbackValues: orderCancelCountCallback
	}
];

export default async () => {
	const toSendMail =
		config.env === 'production' ? ['juan.sancho@conexa.ai', 'jivaldi@oca.com.ar', 'MGamazo@oca.com.ar'] : [];

	const mailOptions: IMailOptionsNodemailer = {
		to: toSendMail,
		subject: `Reporte de usuarios ${dateFormaterDDMMAA()}`,
		text: `Reporte de usuarios ${dateFormaterDDMMAA()}`,
		attachments: [
			{
				filename: `reporte_de_usuarios_${dateFormaterDDMMAA()}.csv`
			}
		]
	};

	const users = await getUsers();

	const usersIds: string[] = users.map((user) => user.userId);

	const orders = await getOrdersByUsers(usersIds);

	const othersModels: IOthersModels[] = [
		{
			name: 'orders',
			data: orders
		}
	];

	await getAndSendReports(columnsConfig, users, othersModels, mailOptions);
	Logger.info(`Se encontraron ${users.length} usuarios en las últimas 24hs`);
};
