import { Logger, catchAsync } from 'conexa-core-server';
import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { receiptSettingsI, resultCancelOrders, printSettings } from '../const/empties';
import { CodeStatusOCAEnum, CreateShipmentResponse, DescriptionStatusOCAEnum, GeneralCodes, PanelCodes } from '../interfaces/oca.interfaces';
import { OcaUser } from '../interfaces/user.interfaces';
import ApiError from '../lib/ApiError';
import { combineLabels } from '../lib/labels';
import { updateCuit } from '../lib/oca';
import { filterOpeationals, validateSettings } from '../lib/user';
import { cancelShipment, getLastDeliveryStatus, newCreateShipment } from '../services/oca.service';
import { filterOrders, formatOrders, getOrder, updateOrder } from '../services/order.service';
import { createShippingService, deleteShippingService, fulfillEvent } from '../services/tiendanube.service';
import { getOcaUser, getUser, getUserOrError, updateUser } from '../services/user.service';

const getOrders = catchAsync(async (req: Request, res: Response) => {
	const { userId, limit, from, sort, dateFrom, dateTo, status, delivery, tag } = req.query;

	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	const orders = await filterOrders({ userId, limit, from, sort, dateFrom, dateTo, status: status as string, delivery: delivery as string, tag });

	const formattedOrder = orders.orders.map((order: any) => {
		return formatOrders(order, user);
	});
	return res.status(httpStatus.OK).json({
		success: true,
		totalOrders: orders.total,
		data: formattedOrder.filter((order: object) => order)
	});
});

const getOrderController = catchAsync(async (req: Request, res: Response) => {
	const { userId, orderId } = req.query;

	const user = await getUserOrError(userId as string);
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	const order = await getOrder(orderId as string);
	if (!order) throw new ApiError(httpStatus.NOT_FOUND, 'panel.order-not-found');
	Logger.info(`@@@ Get order by ID ${orderId} @@@`);

	const formattedOrder = formatOrders(order, user, 'orderById');

	res.status(httpStatus.OK).json({
		success: true,
		data: formattedOrder
	});
});

const editOrder = catchAsync(async (req: Request, res: Response) => {
	const { userId, orderId } = req.query;
	await getUserOrError(userId as string);

	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	const order = await updateOrder(orderId as string, req.body);
	if (!order) throw new ApiError(httpStatus.BAD_REQUEST, 'panel.edit-order-fail');

	Logger.info(`@@@ Updated order by ID ${orderId} @@@`);
	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.edit-order'
	});
});

const cancelOrders = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { orderId } = req.body;

	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	const order = await getOrder(orderId as string);
	if (!order) throw new ApiError(httpStatus.NOT_FOUND, 'panel.order-not-found');
	Logger.info(`@@@ get order by id ${orderId} @@@`);

	const cancelOrder = await cancelShipment(user, order);
	if (cancelOrder.idResult !== '100' && cancelOrder.idResult !== '130') {
		Logger.error(`failed - ${cancelOrder.message}`);
		throw new ApiError(httpStatus.BAD_REQUEST, resultCancelOrders[cancelOrder.idResult as keyof typeof resultCancelOrders]);
	}
	order.trackingStatus = CodeStatusOCAEnum.CANCELLED;
	order.descriptionStatus = DescriptionStatusOCAEnum.CANCELLED;
	order.label = '';
	await order.save();
	await fulfillEvent(user, order);
	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.cancel-order'
	});
});

const downloadsLabel = async (req: Request, res: Response) => {
	try {
		const { userId } = req.query;
		const { orderIds } = req.body;
		if (orderIds.length === 0) throw new ApiError(httpStatus.NOT_FOUND, 'panel.order-not-found');
		const user = await getUserOrError(userId as string);
		Logger.info(`@@@ get user by id ${userId} @@@`);
		const printMethod = user.printMethod ? user.printMethod : 'PDF';
		const base64PDF = await combineLabels(orderIds, printMethod);
		Logger.info(`@@@ Downloading label for order ${orderIds} @@@`);

		res.status(httpStatus.OK).json({
			success: true,
			code: 'panel.downloads-labels',
			data: base64PDF
		});
	} catch (error: any) {
		Logger.error(error);
		throw new Error(error);
	}
};

const lastStatusOrder = catchAsync(async (req: Request, res: Response) => {
	const { userId, orderId } = req.query;
	Logger.info(`@@@ get user by id ${userId} @@@`);
	await getUserOrError(userId as string);

	Logger.info(`@@@ get order by id ${orderId} @@@`);
	const order = await getOrder(orderId as string);
	if (!order) throw new ApiError(httpStatus.NOT_FOUND, 'panel.order-not-found');

	const { shipmentNumber, orderWithdrawal } = order;
	const status = await getLastDeliveryStatus(shipmentNumber, orderWithdrawal);

	res.status(httpStatus.OK).json({
		status: 'success',
		code: 'panel.get-last-status-order',
		data: status
	});
});

const getReceiptSettings = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	const resultReceipt = user.receiptSettings ? user.receiptSettings : receiptSettingsI;
	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.get-receipt-settings',
		receiptSettings: resultReceipt
	});
});

const editReceiptSettings = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { receiptSettings } = req.body;
	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	const data = {
		receiptSettings: { ...user.receiptSettings, ...receiptSettings }
	};

	await updateUser(userId as string, data);

	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.edit-receipt-settings'
	});
});

const getAccount = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	const logInSettings = {
		email: user.username,
		accountNumber: user.accountNumberOca,
		password: user.password // TODO: WTF ???
	};

	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.get-account',
		logInSettings
	});
});

const getAccountLogin = catchAsync(async (req: Request, res: Response) => {
	const { email, password, accountNumber } = req.body;

	const userOca: OcaUser = {
		username: email,
		accountNumberOca: accountNumber
	};

	const user = await getOcaUser(userOca);

	if (!user || user.password !== password) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');

	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.authenticated',
		data: {
			userId: user?.userId,
			storeName: user?.storeData['name'].es,
			storeUrl: user?.storeData['url_with_protocol'],
			printReceipt: user?.printReceipt,
			dispatchSettings: user?.dispatchSettings,
			shippingSettings: user?.shippingSettings,
			remitter: user?.shippingAddress
		}
	});
});

const editAccount = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;

	const userDB = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	if (req.body.logInSettings) {
		const { logInSettings } = req.body;
		const { accountNumber, email, password } = logInSettings;
		userDB.username = email;
		userDB.accountNumberOca = accountNumber;
		userDB.password = password;
	} else {
		const { shippingSettings } = req.body;
		userDB.shippingSettings = { ...userDB.shippingSettings, ...shippingSettings };
		await userDB.save();
		// filtrar operativas que tenemos
		const filter = await filterOpeationals(userDB);
		userDB.shippingSettings = filter.shippingSettings;
		// crear/eliminar shipping en funcion de las operativas seteadas
		await deleteShippingService(userId as string);
		await createShippingService(userId as string, filter.carrierOptions);
	}

	await userDB.save();
	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.edit-account'
	});
});

const getAccountSettings = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;

	const userDB = await getUser(userId as string);
	if (!userDB) throw new ApiError(httpStatus.NOT_FOUND, GeneralCodes.USER_NOT_FOUND);

	await updateCuit(userDB);

	const pendingSettings = validateSettings(userDB);

	return res.status(httpStatus.OK).json({
		success: true,
		code: PanelCodes.GET_ACCOUNT_SETTINGS,
		data: {
			pendingSettings
		}
	});
});

const newCreateOrders = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { orderIds } = req.body;

	if (!orderIds.length) throw new ApiError(httpStatus.NOT_FOUND, PanelCodes.ORDERS_NOT_FOUND_IN_DB);

	const user = await getUserOrError(userId as string);

	Logger.info(`@@@ ${orderIds.length} orders to create @@@`);

	const shipments = await Promise.all(
		orderIds.map(async (orderId: string) => {
			const result = await newCreateShipment(user, orderId);
			result.orderNumber = orderId;
			const { success, error } = result;
			const errorMessage = !success ? `- Error: ${error}` : '';
			Logger.info(`@@@ USER: ${userId} - ORDER: ${orderId} - Success: ${success} ${errorMessage} @@@`);
			return result;
		})
	);

	const allSuccess = !shipments.some((order: CreateShipmentResponse) => !order.success);
	const status = allSuccess ? httpStatus.OK : httpStatus.BAD_REQUEST;

	return res.status(status).json({
		success: allSuccess,
		code: allSuccess ? PanelCodes.SHIPMENT_SUCCESS : PanelCodes.SHIPMENT_FAILED,
		data: shipments
	});
});
const getPrintSettings = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { printMethod } = await getUserOrError(userId as string);
	return res.status(httpStatus.OK).json({
		success: true,
		code: PanelCodes.GET_ACCOUNT_SETTINGS,
		data: {
			printMethod,
			printSettings
		}
	});
});

const editPrintSettings = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { printMethod } = req.body;
	const userDB = await getUserOrError(userId as string);

	Logger.info(`@@@ get user by id ${userId} @@@`);

	userDB.printMethod = printMethod || 'PDF';
	await userDB.save();
	res.status(httpStatus.OK).json({
		success: true,
		code: 'panel.edit-print-settings'
	});
});

export default {
	getOrders,
	getOrderController,
	editOrder,
	cancelOrders,
	downloadsLabel,
	lastStatusOrder,
	getReceiptSettings,
	editReceiptSettings,
	getAccount,
	editAccount,
	getAccountLogin,
	getAccountSettings,
	newCreateOrders,
	getPrintSettings,
	editPrintSettings
};
