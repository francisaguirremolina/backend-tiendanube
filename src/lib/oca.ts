import axios from 'axios';
import { Logger } from 'conexa-core-server';
import fs from 'fs';
import httpStatus from 'http-status';
import { OcaTypes } from 'oca-package';
import { Ecommerce } from 'oca-package/dist/interface/oca.interface';
import { TiendanubeTypes } from 'tiendanube-sdk';
import { Product } from 'tiendanube-sdk/dist/@types/tiendanube.interfaces';
import { ItemsCart } from '../interfaces/common.interfaces';
import config from '../config/config';
import {
	ErrorCodeMessage,
	ErrorMessage,
	ShippingSettingsDestination,
	ShippingSettingsOrigin,
	URL_SUBSCRIBE_WEBHOOK_OCA_PROD,
	URL_SUBSCRIBE_WEBHOOK_OCA_TEST,
	URL_UNSUBSCRIBE_WEBHOOK_OCA_PROD,
	URL_UNSUBSCRIBE_WEBHOOK_OCA_TEST
} from '../const/empties';
import { IGetOperationals, OnboardingCodes, PackageData, ShippingSettingsToOperative } from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { UserIDoc } from '../interfaces/user.interfaces';
import { calculatePackageData, getCuit, formatDestinationOrder } from '../services/oca.service';
import ApiError from './ApiError';

const is_production = config.env === 'production';

const WEBHOOKSOCAURLSUBSCRIBE = is_production ? URL_SUBSCRIBE_WEBHOOK_OCA_PROD : URL_SUBSCRIBE_WEBHOOK_OCA_TEST;
const WEBHOOKSOCAURLUNSUBSCRIBE = is_production ? URL_UNSUBSCRIBE_WEBHOOK_OCA_PROD : URL_UNSUBSCRIBE_WEBHOOK_OCA_TEST;

const APIURL = `${config.api.url}/api/v1/webhooks/webhooksoca`;

const deliveryTime = (days: number) => {
	if (!days) throw new ApiError(httpStatus.BAD_REQUEST, 'Days not found');

	const millisecondsInDay = 24 * 60 * 60 * 1000;
	const currentDate = new Date();
	let addedDays = 0;

	while (addedDays < days) {
		currentDate.setTime(currentDate.getTime() + millisecondsInDay);
		if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
			addedDays++;
		}
	}

	let string = currentDate.toISOString();
	string = string.slice(0, string.lastIndexOf('.'));
	string += '-0300';

	return string;
};

const filterObject = (arrayData: any, key: any) => {
	const hash: any = {};
	const filteredArr = arrayData.filter((o: any) => (hash[o[key]] ? false : (hash[o[key]] = true)));
	return filteredArr;
};

const subscribeWebhooksOCA = async (accountNumber: string) => {
	try {
		const webhooksOCA = {
			nrocuenta: accountNumber,
			urlapi: APIURL,
			origen: 'TiendaNube',
			headers: [{ clave: 'token', valor: config.tokenHeader }]
		};
		const result = await axios(WEBHOOKSOCAURLSUBSCRIBE, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			data: webhooksOCA
		});
		Logger.info(`subsribe webhooks OK ${JSON.stringify(result?.data)}`);
		return result?.data;
	} catch (error: any) {
		Logger.error(`subscribe webhooks ${error?.response?.data?.error}`);
		return error?.response?.data?.error;
	}
};

const unSubscribeWebhooksOCA = async (accountNumber: string) => {
	try {
		const webhooksOCA = {
			nrocuenta: accountNumber,
			origen: 'TiendaNube'
		};
		const result = await axios(WEBHOOKSOCAURLUNSUBSCRIBE, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			data: webhooksOCA
		});
		Logger.info(`unsubsribe webhooks OK ${JSON.stringify(result?.data)}`);
		return result?.data;
	} catch (error: any) {
		Logger.error(`unsubscribe webhooks ${error?.response?.data?.error}`);
		return error?.response?.data?.error;
	}
};

const removeFile = async (path: string): Promise<boolean> => {
	try {
		if (fs.existsSync(path)) fs.rmSync(path);
		return true;
	} catch (error) {
		Logger.error(JSON.stringify(error));
		return false;
	}
};

const filterOperativesTN = (operatives: any) => {
	return {
		doorToDoor: operatives.doorToDoor.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		}),
		doorToStore: operatives.doorToStore.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		}),
		storeToDoor: operatives.storeToDoor.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		}),
		storeToStore: operatives.storeToStore.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		}),
		storeToLocker: operatives.storeToLocker.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		}),
		doorToLocker: operatives.doorToLocker.map((operative: IGetOperationals) => {
			return { value: operative.idOperational, name: operative.description };
		})
	};
};

const createShipmentHandleError = (
	error: any
): {
	message: string;
	codeMessage: string;
} | null => {
	// OCA error: El Centro de Imposición/Agente Oficial de origen no se encuentra habilitado
	if (error.message.includes('origen no se encuentra habilitado')) {
		return {
			message: ErrorMessage.INVALID_ORIGIN_SUCURSAL,
			codeMessage: ErrorCodeMessage.INVALID_ORIGIN_SUCURSAL
		};
	}

	// OCA error: El Centro de Imposición/Agente Oficial de destino no se encuentra habilitado
	if (error.message.includes('destino no se encuentra habilitado')) {
		return {
			message: ErrorMessage.INVALID_DESTINATION_SUCURSAL,
			codeMessage: ErrorCodeMessage.INVALID_DESTINATION_SUCURSAL
		};
	}

	// OCA error: Operativas fuera de vigencia/anuladas
	if (error.message.includes('fuera de vigencia')) {
		return {
			message: ErrorMessage.INVALID_OPERATIVE,
			codeMessage: ErrorCodeMessage.INVALID_OPERATIVE
		};
	}

	return null;
};

export { createShipmentHandleError, deliveryTime, filterObject, filterOperativesTN, removeFile, subscribeWebhooksOCA, unSubscribeWebhooksOCA };

const packageToXML = (packageData: PackageData, orderData: OrderDoc['orderData']): string => {
	let packages = '';
	let { weight, width, height, depth, bulks } = packageData;

	weight = weight || 0;
	if (!weight) {
		orderData.products.forEach((product: Product) => {
			weight += parseFloat(product.weight) * parseFloat(product.quantity);
		});
	}

	const length = packageData.length || depth;
	const bulksLength = bulks || 1;

	for (let i = 0; i < bulksLength; i++) {
		packages += `<paquete alto="${(height / bulksLength).toFixed(2)}" ancho="${(width / bulksLength).toFixed(2)}" largo="${(
			length / bulksLength
		).toFixed(2)}" peso="${(weight / bulksLength).toFixed(2)}" valor="${(+orderData.subtotal / bulksLength).toFixed(2)}" cant="1"/> \n`;
	}

	return packages;
};

export const dataToCreateXML = (user: UserIDoc, order: OrderDoc): OcaTypes.CreateShipmentXML => {
	const { orderData, packageData, shippingAddress, recipient, defaultDispatchType } = order;
	const { username, dispatchSettings, accountNumberOca } = user;

	const { defaultTimeRange, defaultDispatchType: dispatchType, defaultStoreId } = dispatchSettings;

	const userShippingAdress = user.shippingAddress;
	const orderShippingAdress = orderData.shipping_address;

	const idci = ShippingSettingsDestination.includes(orderData.shipping_option_code) ? 0 : shippingAddress.impositionCenterId;

	const idCenterImpositionOrigen = ShippingSettingsOrigin.includes(orderData.shipping_option_code) ? defaultStoreId : '0';

	const timeSlotId = Number.isNaN(Number(defaultTimeRange)) ? '1' : defaultTimeRange;

	const idFranjaHoraria = dispatchType && dispatchType !== 'undefined' ? timeSlotId : '1';

	const operativeByOrder = orderData.shipping_option_reference?.split('_')[1];
	const operativeByUser = (user.shippingSettings as ShippingSettingsToOperative)[orderData.shipping_option_code]; // deprecated
	const operativeNumber = operativeByOrder || operativeByUser || '0';

	const notes = order.orderData?.note?.replace('&', '') || 'Sin observaciones';
	const date = new Date().toLocaleDateString('en-GB').split('/').reverse().join('');

	const origin: OcaTypes.OriginToXML = {
		idFranjaHoraria,
		idCenterImpositionOrigen,
		email: username,
		calle: userShippingAdress.address.street,
		nro: userShippingAdress.address.number,
		piso: userShippingAdress.address.floor || '',
		cp: userShippingAdress.address.postalCode,
		localidad: userShippingAdress.address.locality,
		provincia: userShippingAdress.address.province,
		solicitante: userShippingAdress.companyName,
		observaciones: `${userShippingAdress.firstName} ${userShippingAdress.lastName}`,
		fecha: date
	};

	let destination: OcaTypes.DestinationToXML = {
		idci: idci as string,
		nroremito: orderData.number,
		idoperativa: operativeNumber,
		nombre: recipient.firstName || '',
		apellido: recipient.lastName || '',
		email: orderData.customer.email,
		calle: orderShippingAdress.address,
		nro: orderShippingAdress.number,
		piso: orderShippingAdress.floor || '',
		localidad: orderShippingAdress.city,
		provincia: orderShippingAdress.province,
		cp: orderShippingAdress.zipcode,
		celular: orderShippingAdress.phone,
		telefono: orderShippingAdress.phone,
		observaciones: notes
	};
	if (defaultDispatchType.includes('locker')) {
		destination.calle = shippingAddress.street;
		destination.nro = shippingAddress.number;
		destination.piso = shippingAddress.floor || '';
		destination.localidad = shippingAddress.locality;
		destination.provincia = shippingAddress.province;
		destination.cp = shippingAddress.postalCode;
	}

	destination = formatDestinationOrder(destination);
	const packages = packageToXML(packageData, orderData);
	return {
		accountNumber: accountNumberOca,
		origin,
		destination,
		packages,
		ecommerce: Ecommerce.TIENDANUBE
	};
};
export const cuitValidate = (cuit: string) => {
	if (cuit.length !== 13) return false;

	if (cuit[2] !== '-' || cuit[11] !== '-') return false;

	return true;
};

export const updateCuit = async (user: UserIDoc, required = false) => {
	let { cuit } = user;

	try {
		cuit = (await getCuit(user)) || cuit;

		Logger.info(`@@@ Obtaining cuit ${cuit} user: ${user.username} psw: ${user.password} @@@`);
	} catch (error) {
		Logger.error(`@@@ Error obtaining cuit ${error} @@@`);
	}
	if (!cuit && required) throw new ApiError(httpStatus.BAD_REQUEST, OnboardingCodes.CUIT_NOT_FOUND);

	if (!cuitValidate(cuit)) throw new ApiError(httpStatus.BAD_REQUEST, OnboardingCodes.INVALID_CUIT_OCA);

	// eslint-disable-next-line no-param-reassign
	user.cuit = cuit;
	// eslint-disable-next-line no-param-reassign
	user.shippingAddress = { ...user.shippingAddress, cuit };

	await user.save();
};

export const transformPackageData = (order: TiendanubeTypes.Order): PackageData => {
	const itemsCart: ItemsCart[] = order.products.map((product: TiendanubeTypes.Product) => {
		return {
			id: product.id,
			product_id: product.id,
			name: product.name,
			sku: product.sku,
			quantity: +product.quantity,
			free_shipping: product.free_shipping,
			price: +product.price,
			grams: +product.weight,
			dimensions: {
				width: +product.width,
				height: +product.height,
				depth: +product.depth
			}
		};
	});

	const packageData = calculatePackageData(itemsCart);

	return {
		...packageData,
		weight: packageData.weight * 1000,
		length: packageData.depth,
		bulks: packageData.bulks || 1
	};
};
