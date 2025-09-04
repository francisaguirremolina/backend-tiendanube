import mongoose from 'mongoose';
import { TrackingWebhookModel, TrackingWebhookI } from '../interfaces/trackingWebhook';

const TrackingWebhookSchema = new mongoose.Schema<TrackingWebhookI, TrackingWebhookModel>({
	creationDateTime: Date,
	creationDateTimeTrace: [
		{
			date: Date
		}
	],
	shipmentNumber: {
		type: String,
		index: true
	},
	count: Number,
	isTNOrder: Boolean
});

const TrackingWebhook = mongoose.model<TrackingWebhookI, TrackingWebhookModel>('trackingWebhook', TrackingWebhookSchema);

export default TrackingWebhook;
