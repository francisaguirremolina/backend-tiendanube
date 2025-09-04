import mongoose from 'mongoose';
import { OrderDoc, OrderModel } from '../interfaces/order.interfaces';

const OrderSchema = new mongoose.Schema<OrderDoc, OrderModel>({
	// Our DB user ID
	userId: {
		type: String,
		index: true,
		required: true
	},
	orderId: {
		type: String,
		required: true,
		index: true
	},
	orderData: Object,

	// Order withdrawal
	deliveryId: String,

	// Shipping Number
	trackingUrl: String,
	deliveryNumber: String,
	codeOperation: String,
	entryDate: String,
	orderWithdrawal: String,
	trackingStatus: {
		type: String,
		index: true
	},
	shipmentNumber: {
		type: String,
		index: true
	},
	packageSettings: Object,
	packageData: Object,
	defaultDispatchType: String,
	descriptionStatus: String,
	shippingAddress: Object,
	recipient: Object,
	label: String,
	impositionCenterId: String,
	receiptSettings: Object,
	shipmentStatusTrace: [
		{
			status: String,
			description: String,
			date: Date
		}
	]
});

const Order = mongoose.model<OrderDoc, OrderModel>('order', OrderSchema);

export default Order;
