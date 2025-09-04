import { Logger } from 'conexa-core-server';
import httpStatus from 'http-status';
import { TiendanubeSDK } from 'tiendanube-sdk';
import { CodeStatusOCAEnum, DescriptionStatusOCAEnum } from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { getOrder, saveOrder } from '../services/order.service';
import { getUser } from '../services/user.service';
import ApiError from './ApiError';
import { transformPackageData } from './oca';

export const formatItems = (products: any) => {
	const items = products.map((product: any) => {
		return {
			name: product.name,
			price: product.price,
			quantity: product.quantity
		};
	});
	return items;
};

const formatShippingAddress = (addressOrder: any) => {
	const { province, locality, city, number, address, floor, zipcode } = addressOrder;
	return {
		province,
		locality: locality || city,
		number,
		street: address,
		floor,
		apartment: floor,
		postalCode: zipcode
	};
};

export const createOrderByTN = async (userId: string, orderId: string, event = 'order/created') => {
	const user = await getUser(userId);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'User not found');

	const orderInDB = await getOrder(orderId);
	if (orderInDB)
		return {
			success: false,
			message: ` ${orderId} ya se encuentra registrado en la base de datos`
		};

	const Tiendanube = new TiendanubeSDK(user.userId, user.accessToken);

	const order = await Tiendanube.Order.getOrder(orderId);
	if (!order) throw new Error('Order not found');

	if (order.shipping_carrier_name !== 'OCA')
		return {
			success: true,
			data: {
				event,
				id: orderId
			}
		};

	const orderDB: OrderDoc = await saveOrder(order);
	const { shipping_option } = orderDB.orderData;

	// @ts-ignore
	const names = orderDB?.orderData?.shipping_address?.name?.split(' ') || orderDB?.orderData?.customer?.name?.split(' ');
	const firstName = names.length >= 3 ? `${names[0]} ${names[1]}` : `${names[0]}`;
	const lastName = names.length <= 2 ? `${names[1]}` : `${names[2]}`;
	// @ts-ignore
	const fullName = orderDB?.orderData?.shipping_address?.name || orderDB?.orderData?.customer?.name;

	orderDB.trackingStatus = CodeStatusOCAEnum.PENDING;
	orderDB.descriptionStatus = DescriptionStatusOCAEnum.PENDING;

	const packageData = transformPackageData(order);
	orderDB.packageData = packageData;
	
	if (shipping_option === 'Punto de retiro') {
		orderDB.defaultDispatchType = order.shipping_option_code.includes('Locker') ? 'locker' : 'store';
	} else {
		orderDB.defaultDispatchType = 'home';
	}
	const addressOrder = {
		province: 'No informado',
		locality: 'No informado',
		city: 'No informado',
		number: 'No informado',
		address: 'No informado',
		floor: 'No informado',
		zipcode: 'No informado'
	};
	
	// @ts-ignore
	const addressPickUp = orderDB.orderData?.shipping_pickup_details ? orderDB.orderData.shipping_pickup_details.address : addressOrder;
	
	// @ts-ignore
	orderDB.shippingAddress = shipping_option === 'Punto de retiro' ? { ...formatShippingAddress(addressPickUp) } : {};
	
	// @ts-ignore
	orderDB.shippingAddress.impositionCenterId =
		shipping_option === 'Punto de retiro' ? orderDB.orderData.shipping_option_reference?.split('_')[0] : '0';
	// @ts-ignore
	orderDB.recipient = { fullName, firstName, lastName, cuil: orderDB.orderData.customer.identification };
	orderDB.receiptSettings = user.receiptSettings;

	await orderDB.save();
	Logger.info(`@@@ Received order ${orderDB?.orderId} @@@`);

	return {
		success: true,
		message: `Evento ${event} para orden ${orderId} registrado correctamente`,
		data: {
			event,
			orderId
		}
	};
};
