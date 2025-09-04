import { Model, Document } from 'mongoose';

export interface DataTrackingWebhook {
	trackingWebhookRequest?: TrackingWebhook[];
	totalRequest: number;
	requestTN: number;
	otherRequest: number;
	percentageOtherRequest: number;
}

export interface TrackingWebhook {
	creationDateTime: Date;
	creationDateTimeTrace: {
		date: Date;
	}[];
	shipmentNumber: string;
	count: number;
	isTNOrder: boolean;
}

export interface TrackingWebhookI extends TrackingWebhook, Document {}
export type TrackingWebhookModel = Model<TrackingWebhookI>;
