import httpStatus from 'http-status';
import { DataTrackingWebhook, TrackingWebhook as TrackingWebhookI, TrackingWebhookI as TrackingWebhookIModel } from '../interfaces/trackingWebhook';
import ApiError from '../lib/ApiError';
import TrackingWebhook from '../models/TrackingWebhook';
import { getOrderShipmentNumber } from './order.service';

const findTrackingWebhookByShipmentNumber = async (shipmentNumber: string): Promise<TrackingWebhookIModel | null> => {
	return TrackingWebhook.findOne({ shipmentNumber });
};

const createTrackingWebhook = async (trackingWebhook: TrackingWebhookI): Promise<TrackingWebhookI> => {
	try {
		return await TrackingWebhook.create(trackingWebhook);
	} catch (error) {
		throw new ApiError(httpStatus.BAD_REQUEST, `${JSON.stringify(error)}`);
	}
};

const serviceTrackingWebhook = async (shipmentNumber: string): Promise<void> => {
	const order = await getOrderShipmentNumber(shipmentNumber);
	const isTNOrder = !!order;
	const trackingWebhook = await findTrackingWebhookByShipmentNumber(shipmentNumber);

	if (trackingWebhook) {
		trackingWebhook.creationDateTimeTrace.push({ date: new Date() });
		trackingWebhook.isTNOrder = isTNOrder;
		trackingWebhook.count += 1;
		await trackingWebhook.save();
	} else {
		await createTrackingWebhook({
			creationDateTime: new Date(),
			isTNOrder,
			count: 1,
			creationDateTimeTrace: [{ date: new Date() }],
			shipmentNumber
		});
	}
};

const findTrackingWebhookFromTo = async (dateFrom: string, dateTo: string) => {
	return TrackingWebhook.find({ creationDateTime: { $gte: dateFrom, $lte: dateTo } }).select(' -creationDateTimeTrace._id -_id -__v');
};

const findTrackingWebhook = async () => {
	return TrackingWebhook.find().select(' -creationDateTimeTrace._id -_id -__v');
};

const filterDataTracking = (data: TrackingWebhookI[]): DataTrackingWebhook => {
	if (data.length === 0)
		return {
			totalRequest: 0,
			requestTN: 0,
			otherRequest: 0,
			percentageOtherRequest: 0
		};
	const totalRequest = data.reduce((accumulator, currentValue) => accumulator + currentValue.count, 0);
	const requestTN = data.filter((element) => element.isTNOrder).reduce((accumulator, currentValue) => accumulator + currentValue.count, 0);
	return {
		totalRequest,
		requestTN,
		otherRequest: totalRequest - requestTN,
		percentageOtherRequest: +(((totalRequest - requestTN) * 100) / totalRequest).toFixed(2),
		trackingWebhookRequest: data
	};
};
const getTrackingWebhookService = async (dateFrom?: string, dateTo: string | Date = new Date()) => {
	let dataTracking: TrackingWebhookI[] = [];
	if (dateFrom) {
		dataTracking = await findTrackingWebhookFromTo(dateFrom, dateTo as string);
	} else {
		dataTracking = await findTrackingWebhook();
	}
	return filterDataTracking(dataTracking);
};

export { getTrackingWebhookService, serviceTrackingWebhook };
