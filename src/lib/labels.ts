import { Logger } from 'conexa-core-server';
import httpStatus from 'http-status';
import Papa from 'papaparse';
import { getLabelsToPDF } from '../services/oca.service';
import { getDataReceipt, getOrder } from '../services/order.service';
import { generateReceipt } from './pdf';
import { GeneralCodes, OrderTracking } from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { getUser } from '../services/user.service';
import ApiError from './ApiError';
import { mergePdfBuffers } from '../services/pdf.service';

const getReceipt = async (order: OrderDoc): Promise<Buffer | null> => {
	const user = await getUser(order.userId);

	if (!user) throw new ApiError(httpStatus.NOT_FOUND, GeneralCodes.USER_NOT_FOUND);

	let { isReceiptActive, receiptConfig } = user.receiptSettings;

	if (!isReceiptActive && !order.receiptSettings.isReceiptActive) {
		Logger.info(`ESTA ORDEN RETORNA NULL ${order.orderId}`);
		return null;
	}

	if (!isReceiptActive && order.receiptSettings.receiptConfig) receiptConfig = order.receiptSettings.receiptConfig;

	Logger.info(`@@@ get data receipt ${order.orderId} @@@`);
	const dataReceipt = getDataReceipt(order, user, receiptConfig);
	const receipt = await generateReceipt(dataReceipt, receiptConfig);
	if (!receipt) return null;
	return Buffer.from(receipt, 'base64');
};

export const combineLabels = async (orderIds: any, printMethod: string) => {
	const receiptsBuffer: Buffer[] = [];
	const orders: OrderTracking[] = await Promise.all(
		orderIds.map(async (orderId: string) => {
			const order = await getOrder(orderId);
			const receipt = await getReceipt(order!);
			if (receipt) {
				Logger.info(`@@@ Receipt OK to order ${orderId}`);
				receiptsBuffer.push(receipt);
			}

			if (!order?.orderWithdrawal || !order?.shipmentNumber) return Logger.error(`A LA orden ${orderId} le faltan datos para crear la etiqueta`);
			Logger.info(
				`@@@ ${JSON.stringify({
					deliveryId: order?.orderWithdrawal,
					deliveryNumber: order?.shipmentNumber
				})} @@@`
			);
			return {
				deliveryId: order?.orderWithdrawal,
				deliveryNumber: order?.shipmentNumber
			};
		})
	);

	const ordersBuffer = Buffer.from(await getLabelsToPDF(orders, printMethod), 'base64');
	const ordersAndReceipts = [ordersBuffer, ...receiptsBuffer];
	const data = await mergePdfBuffers(ordersAndReceipts);
	return data;
};

export const parseCsvToObject = (csv: string): object[] => {
	const results = Papa.parse(csv, { header: true });
	return results.data as object[];
};
