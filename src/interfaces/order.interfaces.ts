import { Document, Model } from 'mongoose';
import { TiendanubeTypes } from 'tiendanube-sdk';
import { PackageData, ReceiptData, ShippingAddress } from './oca.interfaces';
import { PackageSettings } from './onboarding.interfaces';
import { ReceiptSettings } from './user.interfaces';

export interface Order {
	// Tiendanube User ID
	userId: string;

	// Tiendanube Order ID
	orderId: string;

	packageSettings?: PackageSettings;
	packageData: PackageData;

	// Items order
	orderData: TiendanubeTypes.Order;
	trackingUrl: string;
	deliveryId: string;
	deliveryNumber: string;
	codeOperation: string;
	entryDate: string;
	orderWithdrawal: string;
	trackingStatus: string;
	shipmentNumber: string;
	defaultDispatchType: string;
	descriptionStatus: string;
	shippingAddress: ShippingAddress;
	recipient: ReceiptData;
	impositionCenterId: string;
	receiptSettings: ReceiptSettings;
	shipmentStatusTrace: {
		status: string;
		description: string;
		date: Date;
	}[];

	label?: string;
}

export interface OrderDoc extends Order, Document {}

export type OrderModel = Model<OrderDoc>;
