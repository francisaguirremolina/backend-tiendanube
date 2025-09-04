import { Model, Document } from 'mongoose';

export type ReceiptConfig = {
	isOrderInfoIncluded: boolean;
	isRemitterIncluded: boolean;
	isNotesIncluded: boolean;
	isClientIdIncluded: boolean;
};

export type ReceiptSettings = {
	isReceiptActive: boolean;
	receiptConfig: ReceiptConfig;
};

type PackageSettings = {
	width: number;
	height: number;
	length: number;
};

type DispatchSettings = {
	defaultStoreId: string;
	defaultDispatchType: string;
	activeDays: object[];
	defaultTimeRange: string;
};

export type ShippingSettings = {
	doorToDoor?: string;
	doorToStore?: string;
	storeToStore?: string;
	storeToDoor?: string;
};
type address = {
	province: string;
	locality: string;
	number: number;
	street: string;
	floor?: string;
	apartment?: string;
	postalCode: number;
};
type ShippingAddres = {
	firstName: string;
	lastName: string;
	companyName: string;
	cuit: string;
	address: address;
};

export interface FilterOpeationals {
	key: string;
	value: string;
}
export interface UserI {
	// Tiendanube User ID
	userId: string;

	// Tiendanube Access Token
	accessToken: string;
	cookieToken: string;

	// Tiendanube Shipping ID
	carrierId: number;

	// Tiendanube Store Data
	storeData: {
		[key: string]: any;
	};

	// Client Auth
	apiKey: string;

	// User OCA
	username: string;

	// Pass OCA
	password: string;

	// Account Number Oca
	accountNumberOca: string;

	// Dates
	dateModified: Date;
	dateCreated: Date;

	// package setting/info
	packageSettings: PackageSettings;

	printReceipt: boolean;

	sendDataOCA: boolean;

	// dispatch setting/info
	dispatchSettings: DispatchSettings;

	// shipping setting/info PaP/PaS/SaP/SaS
	shippingSettings: ShippingSettings;

	// shipping address
	shippingAddress: ShippingAddres;

	receiptSettings: ReceiptSettings;

	cuit: string;

	lockerMigration: boolean;

	printMethod: string;
}

export interface UserIDoc extends UserI, Document {}

export interface UserIModel extends Model<UserIDoc> {
	findByUserId(userId: string): Promise<UserIDoc | null>;
}

export type AuthoredUser = Pick<UserI, 'userId' | 'accessToken'>;
export type OcaUser = Pick<UserI, 'username' | 'accountNumberOca'>;

export type UpdateUserBody = Partial<UserI>;

export interface UserIWithTokens {
	user: UserIDoc;
}
