import { Logger } from 'conexa-core-server';
import httpStatus from 'http-status';
import { ocaControllers, OcaTypes } from 'oca-package';
import { TiendanubeSDK } from 'tiendanube-sdk';
import { Order } from 'tiendanube-sdk/dist/@types/tiendanube.interfaces';
import { Client, MAX_VOLUME, TrackingURL } from '../const/empties';
import { ItemsCart } from '../interfaces/common.interfaces';
import {
	BranchesNearby,
	CodeStatusOCAEnum,
	CreateShipmentResponse,
	DescriptionStatusOCAEnum,
	DestinationOCA,
	IColumnsConfig,
	IMailOptionsNodemailer,
	IOthersModels,
	OnboardingCodes,
	OrderTracking,
	PackageData,
	PanelCodes,
	QuoteProps,
	Webhooks
} from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { UserI, UserIDoc } from '../interfaces/user.interfaces';
import ApiError from '../lib/ApiError';
// eslint-disable-next-line import/no-cycle
import { dataToCreateXML, deliveryTime, filterOperativesTN, subscribeWebhooksOCA, transformPackageData, unSubscribeWebhooksOCA } from '../lib/oca';
import { createOrderByTN } from '../lib/orders';
import { getOrder } from './order.service';
import { fulfillOrder } from './tiendanube.service';
import config from '../config/config';

// TODO: .ENV PROD ???
const forceProd = config.oca.forceProd === 'true';
const filterHours = (officeHours: string) => {
	if (officeHours === ' A confirmar') return [{ day: 1, start: '830', end: '17' }];
	if (!officeHours) return [];
	const result: any = officeHours.split(' ');
	const weekly: any = {
		LUN: 1,
		MAR: 2,
		MIE: 3,
		JUE: 4,
		VIE: 5,
		VIER: 5,
		SAB: 6
	};
	const weeklyHours = [];
	// eslint-disable-next-line no-plusplus
	for (let index = weekly[result[0]]; index <= weekly[result[2]]; index++) {
		weeklyHours.push({ day: index, start: result[3], end: result[5] });
	}
	return weeklyHours;
};

const filterBranchesPackage = async (branches: object[], service: string): Promise<BranchesNearby[]> => {
	const services = {
		delivery: 'Entrega de paquetes',
		admission: 'Admisión de paquetes'
	};
	const offices: any = [];
	branches.forEach((branch: any) => {
		if (branch.services.includes(services[service as keyof typeof services])) {
			const office: BranchesNearby = {
				name: branch.branchOffice,
				impositionCenterId: branch.impositionCenterId,
				phone: branch.phone,
				officeHours: filterHours(branch.officeHours),
				address: {
					address: branch.address.street,
					province: branch.address.province,
					locality: branch.address.locality,
					city: branch.address.locality,
					number: branch.address.number || 0,
					street: branch.address.street || '',
					postalCode: branch.address.postalCode || 0,
					latitude: branch.lat,
					longitude: branch.long
				}
			};
			if (services[service as keyof typeof services] === 'Admisión de paquetes') {
				delete office.phone;
				delete office.officeHours;
				delete office!.address!.latitude;
				delete office!.address!.longitude;
				delete office!.address!.address;
				delete office!.address!.city;
			}
			offices.push(office);
		}
	});
	return offices;
};

const pickupDaysCalc = (activeDays: any[]): number => {
	const newActiveDays = activeDays.filter((day) => day.active);
	if (newActiveDays.length === 0) return 0;

	const day = new Date().getDay();

	let counter = day + 1;

	while (counter <= 7) {
		// eslint-disable-next-line @typescript-eslint/no-loop-func
		const pickupDay = newActiveDays.find((dayFilter) => dayFilter.day === counter);
		if (pickupDay) {
			let totalDays = pickupDay.day - day;
			if (totalDays <= 0) totalDays = 5 + totalDays;
			return totalDays;
		}
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions, no-plusplus
		counter >= 5 ? (counter = 1) : counter++;
	}
	return 0;
};

/**
 * Obtain a range of close stores, with a range of 10 cp's.
 * @param {number} cp
 * @returns {Promise<array>}
 */
const getNearbyStores = async (cp: number) => {
	try {
		const { getBranchOffices } = ocaControllers.deliveryController;
		const offices = await getBranchOffices(cp, forceProd);
		const filterOffices = filterBranchesPackage(offices, 'admission'); // filter response
		return await filterOffices;
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.branches-not-found');
	}
};

/**
 * Obtains the operations per user.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<array>}
 */
const getOperationalByUser = async (email: string, password: string) => {
	try {
		const { getOperationalsByUserTN } = ocaControllers.userController;
		const operativasByUser = await getOperationalsByUserTN(email, password, forceProd);
		return operativasByUser;
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new Error('Error in get operativas by user');
	}
};

/**
 * Downloads labels
 * @param order
 * @returns labels
 */
const downloadsLabels = async (order: OrderDoc) => {
	const { orderWithdrawal, shipmentNumber } = order;
	const label = await ocaControllers.deliveryController.getDeliveryTicket(orderWithdrawal, shipmentNumber);
	return label;
};

/**
 * Calculate volume, weight and price of products
 * @param items: ItemsCart[]
 * @returns
 */

const calculatePackageData = (items: ItemsCart[]): PackageData => {
	const toOcaVolume = 1000000;
	const toOcaWeight = 1000;
	const isMixedCart = items.some((item) => item.free_shipping === true) && items.some((item) => item.free_shipping === false);
	const maxWidth = items.reduce((acc, item) => (item.dimensions.width > acc ? item.dimensions.width : acc), 0);
	const maxDepth = items.reduce((acc, item) => (item.dimensions.depth > acc ? item.dimensions.depth : acc), 0);
	const packageData = items.reduce(
		(acc, item) => {
			if ((isMixedCart && item.free_shipping === false) || !isMixedCart) {
				const { quantity } = item;
				acc.totalWidth += item.dimensions.width * quantity;
				acc.totalHeight += item.dimensions.height * quantity;
				acc.totalDepth += item.dimensions.depth * quantity;
				acc.totalVolume += item.dimensions.width * item.dimensions.height * item.dimensions.depth * quantity;
				acc.totalWeight += item.grams * quantity;
				acc.totalPrice += item.price * quantity;
			}
			return acc;
		},
		{
			totalWidth: 0,
			totalHeight: 0,
			totalDepth: 0,
			totalVolume: 0,
			totalWeight: 0,
			totalPrice: 0
		}
	);

	const { totalHeight, totalWeight, totalPrice } = packageData;
	const totalVolume = maxWidth * maxDepth * totalHeight;
	return {
		width: maxWidth,
		depth: maxDepth,
		height: totalHeight,
		volume: totalVolume / toOcaVolume,
		weight: totalWeight / toOcaWeight,
		price: totalPrice
	};
};

/**
 * Get shipping quote
 * @param user: UserIDoc
 * @param destination: object
 * @param items: object[]
 * @returns
 */
const getRatesService = async (user: UserIDoc, destination: DestinationOCA, items: ItemsCart[]) => {
	const { volume, weight, price: priceProducts, width, height, depth } = calculatePackageData(items);

	if (volume > MAX_VOLUME) {
		throw new ApiError(httpStatus.BAD_REQUEST, `Exceeded in size ${volume}(${MAX_VOLUME} allowed)`);
	}


	const shippingSetting: any = [];
	Object.entries(user.shippingSettings).map(async ([key, value]) => {
		shippingSetting.push({ key, value });
	});
	const rates: any = [];

	const pickupDays: number = pickupDaysCalc(user.dispatchSettings?.activeDays || []);

	// eslint-disable-next-line no-restricted-syntax
	for await (const shipping of shippingSetting) {
		if (!shipping.value) throw new ApiError(httpStatus.BAD_REQUEST, 'Some params are missing in getRates');

		const quoteProps: QuoteProps = {
			weight,
			totalVolume: volume,
			zipcodeOrigin: Number(user.shippingAddress.address.postalCode),
			zipcodeTarget: destination.postal_code,
			quantityPackages: 1,
			price: priceProducts,
			width: shipping.key.includes('Locker') ? width : 0,
			height: shipping.key.includes('Locker') ? height : 0,
			depth: shipping.key.includes('Locker') ? depth : 0
		};
		const ratesShipment = await ocaControllers.orderController.getQuoteShipping(user.cuit || user.shippingAddress.cuit, shipping, quoteProps);
		const price = parseFloat(parseFloat(ratesShipment.total).toFixed(2)) * 1.21;
		if (ratesShipment?.error) {
			Logger.error(JSON.stringify(quoteProps));
			Logger.error(JSON.stringify(`${ratesShipment.error}: operativa: ${shipping.value}, cuit: ${user.cuit || user.shippingAddress.cuit}`));
			// eslint-disable-next-line no-continue
			continue;
		}
		// eslint-disable-next-line radix
		let minDelivery = parseInt(ratesShipment.deliveryTime) + pickupDays;
		// OCA counts the withdrawal day as one of the days they calculate for delivery
		// eslint-disable-next-line no-plusplus
		if (pickupDays > 0) --minDelivery;

		if (shipping.key.includes('ToDoor')) {
			rates.push({
				name: 'OCA ENVÍO A DOMICILIO',
				code: `${shipping.key}`,
				price,
				price_merchant: price,
				currency: 'ARS',
				type: 'ship',
				reference: `0_${shipping.value}`,
				min_delivery_date: deliveryTime(minDelivery)
			});
		} else if (shipping.key.includes('Locker')) {
			// obtain branches that only deliver packages
			const { getBranchOffices } = ocaControllers.deliveryController;
			const branches = await getBranchOffices(destination.postal_code, forceProd);

			const lockerOffices = branches.filter((branch) => {
				return branch.agencyType === 'eLocker';
			});
			const filterOffices = await filterBranchesPackage(lockerOffices, 'delivery');
			// eslint-disable-next-line no-restricted-syntax
			for (const office of filterOffices) {
				rates.push({
					name: `OCA - Retiro por ${office.name}`,
					code: `${shipping.key}`,
					price,
					price_merchant: price,
					currency: 'ARS',
					type: 'pickup',
					reference: `${office.impositionCenterId}_${shipping.value}`,
					address: {
						address: office?.address?.address,
						number: office?.address?.number,
						locality: office?.address?.locality,
						city: office?.address?.locality,
						province: office.address?.province,
						country: 'Argentina',
						phone: office.phone,
						zipcode: office.address?.postalCode,
						latitude: office.longitude,
						longitude: office.longitude
					},
					hours: office.officeHours,
					min_delivery_date: deliveryTime(minDelivery),
					availability: true
				});
			}
		} else {
			// obtain branches that only deliver packages
			const { getBranchOffices } = ocaControllers.deliveryController;
			const branches = await getBranchOffices(destination.postal_code, forceProd);

			const storeOffices = branches.filter((branch) => {
				return branch.agencyType !== 'eLocker';
			});
			const filterOffices = await filterBranchesPackage(storeOffices, 'delivery'); // filter response
			// eslint-disable-next-line no-restricted-syntax
			for (const office of filterOffices) {
				rates.push({
					name: `OCA ENVÍO A SUCURSAL ${office.name}`,
					code: `${shipping.key}`,
					price,
					price_merchant: price,
					currency: 'ARS',
					type: 'pickup',
					reference: `${office.impositionCenterId}_${shipping.value}`,
					address: {
						address: office?.address?.address,
						number: office?.address?.number,
						locality: office?.address?.locality,
						city: office?.address?.locality,
						province: office.address?.province,
						country: 'Argentina',
						phone: office.phone,
						zipcode: office.address?.postalCode,
						latitude: office.longitude,
						longitude: office.longitude
					},
					hours: office.officeHours,
					min_delivery_date: deliveryTime(minDelivery),
					availability: true
				});
			}
		}
	}

	return rates;
};

const cancelShipment = async (user: any, order: any) => {
	const { username, password } = user;
	const { orderWithdrawal } = order;

	const resultCancelShipment = await ocaControllers.deliveryController.cancelShipment(username, password, orderWithdrawal);
	return resultCancelShipment;
};

const getLastDeliveryStatus = async (deliveryNumber: string, orderWithdrawal: string) => {
	const lastStatus = await ocaControllers.deliveryController.getLastDeliveryStatus(deliveryNumber, orderWithdrawal);
	return lastStatus;
};

const getBranchOfficeDelivery = async (postalCode: number) => {
	const { getBranchOffices } = ocaControllers.deliveryController;
	const branches = await getBranchOffices(postalCode, forceProd);
	const filterOffices = await filterBranchesPackage(branches, 'delivery'); // filter response
	return filterOffices;
};

const subscribeWebhookService = async (accountNumberOca: string) => {
	const subscribe = await subscribeWebhooksOCA(accountNumberOca);
	return subscribe;
};
const unSubscribeWebhookService = async (accountNumberOca: string) => {
	const subscribe = await unSubscribeWebhooksOCA(accountNumberOca);
	return subscribe;
};

const getOperationalByUserTN = async (email: string, password: string) => {
	try {
		const { getOperationalsByUserTN } = ocaControllers.userController;
		const operativasByUser = await getOperationalsByUserTN(email, password, forceProd);
		return filterOperativesTN(operativasByUser);
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.operationals-not-found');
	}
};

const getLabelsToPDF = async (orders: OrderTracking[], printMethod: string) => {
	try {
		const { getDeliveryTickets } = ocaControllers.deliveryController;
		return await getDeliveryTickets(orders, printMethod);
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.operationals-not-found');
	}
};

const getAndSendReports = async (
	columnsConfig: IColumnsConfig[],
	mainModel: any,
	othersModels?: IOthersModels[],
	emailOptions?: IMailOptionsNodemailer
): Promise<any> => {
	try {
		const { generateReport } = ocaControllers.reportsController;
		return await generateReport(columnsConfig, mainModel, othersModels, emailOptions);
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.operationals-not-found');
	}
};

const getTokenOCA = async (username: string, password: string): Promise<string | null> => {
	try {
		return await ocaControllers.authController.getTokenAccountData(username, password);
	} catch (error) {
		Logger.error(JSON.stringify(error));
		return null;
	}
};

const getCuit = async (user: UserIDoc | UserI) => {
	try {
		const dataAccount = await ocaControllers.authController.getAccountData(user.username, user.password);
		return dataAccount.cuitempresa;
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, OnboardingCodes.CUIT_NOT_FOUND);
	}
};

const getAccountNumberOca = async (username: string, password: string) => {
	try {
		const dataAccount = await ocaControllers.authController.getAccountData(username, password);
		return dataAccount.nrocuenta;
	} catch (error) {
		Logger.error(JSON.stringify(error));
		throw new ApiError(httpStatus.NOT_FOUND, OnboardingCodes.ACCOUNT_NUMBER_NOT_FOUND);
	}
};
const newCreateShipment = async (user: UserIDoc, orderId: string): Promise<CreateShipmentResponse> => {
	const { userId, accessToken } = user;

	// FIND ORDER IN DB
	let order = await getOrder(orderId);

	// FIND ORDER IN TN
	const tiendanube = new TiendanubeSDK(userId, accessToken);
	let orderInTn: Order;
	try {
		orderInTn = await tiendanube.Order.getOrder(orderId);
		// CHECK IF ORDER IS FROM OCA
		if (orderInTn.shipping_carrier_name !== Client) {
			return {
				success: false,
				error: PanelCodes.ORDER_NOT_FROM_OCA
			};
		}
	} catch {
		return {
			success: false,
			error: PanelCodes.ORDER_NOT_FOUND_IN_TN
		};
	}

	if (!order) {
		try {
			await createOrderByTN(userId, orderId, Webhooks.CREATED);
			order = await getOrder(orderId);
			if (!order)
				return {
					success: false,
					error: PanelCodes.ORDER_NOT_FOUND_IN_TN
				};
		} catch {
			return {
				success: false,
				error: PanelCodes.ORDER_NOT_FOUND_IN_TN
			};
		}
	}

	// CHECK IF ORDER IS PENDDING
	if (order.trackingStatus !== CodeStatusOCAEnum.PENDING) {
		return {
			success: true,
			label: order.label || ''
		};
	}

	if (!order.packageData) {
		order.packageData = transformPackageData(orderInTn);
		await order.save();
	}

	const createShipmentData: OcaTypes.CreateShipmentXML = dataToCreateXML(user, order);
	const result = await ocaControllers.deliveryController.newCreateShipment(user.username, user.password, createShipmentData);

	const { error, shipment } = result;

	if (error) {
		return {
			success: false,
			error: error.codeMessage
		};
	}

	if (!shipment) {
		return {
			success: false,
			error: PanelCodes.SHIPMENT_FAILED
		};
	}

	const { operationCode, entryDate, orderWithdrawal, shipmentNumber } = shipment;
	const trackingUrl = `${TrackingURL}/${shipmentNumber}`;

	order.codeOperation = operationCode;
	order.entryDate = entryDate;
	order.orderWithdrawal = orderWithdrawal;
	order.shipmentNumber = shipmentNumber;
	order.trackingUrl = trackingUrl;
	order.trackingStatus = CodeStatusOCAEnum.CREATED;
	order.descriptionStatus = DescriptionStatusOCAEnum.CREATED;

	try {
		await fulfillOrder(user, order, trackingUrl);
		Logger.info(`@@@ FULFILL ${orderId} @@@`);
	} catch (errorTwo) {
		Logger.error(JSON.stringify(errorTwo));
	}

	await order.save();

	return {
		success: true,
		orderNumber: order.orderId
	};
};
const FieldsToFormat = ['piso', 'observaciones', 'calle', 'nro'];

const formatDestinationField = (field: unknown): string => {
	const fortmatField = typeof field === 'string' ? field : String(field);
	return fortmatField.replace(/[^a-zA-Z0-9 ]/g, '');
};

const formatDestinationOrder = (destination: any) => {
	FieldsToFormat.forEach((field) => {
		// eslint-disable-next-line no-param-reassign
		destination[field] = formatDestinationField(destination[field]);
	});

	return destination;
};

export {
	calculatePackageData,
	cancelShipment,
	downloadsLabels,
	getAndSendReports,
	getBranchOfficeDelivery,
	getCuit,
	getAccountNumberOca,
	getLabelsToPDF,
	getLastDeliveryStatus,
	getNearbyStores,
	getOperationalByUser,
	getOperationalByUserTN,
	getRatesService,
	getTokenOCA,
	newCreateShipment,
	subscribeWebhookService,
	unSubscribeWebhookService,
	formatDestinationOrder
};
