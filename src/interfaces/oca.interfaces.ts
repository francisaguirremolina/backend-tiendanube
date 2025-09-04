import { ReceiptConfig } from './user.interfaces';

export interface ShippingAddress {}

export interface Order {
	shippingAddress: ShippingAddress;
}

export interface QuoteProps {
	weight: number;
	totalVolume: number;
	zipcodeOrigin: number;
	zipcodeTarget: number;
	quantityPackages: number;
	price: number;
	width?: number;
	height?: number;
	depth?: number;
}

export interface RatesShipment {
	cuit: string;
	operativeNumber: number;
	quoteProps: QuoteProps;
}

interface Address {
	address?: string;
	province?: string;
	locality?: string;
	city?: string;
	number?: number;
	street?: string;
	postalCode?: number;
	latitude?: string;
	longitude?: string;
}

export interface BranchesNearby {
	name: string;
	impositionCenterId: string;
	phone?: string;
	officeHours?: object;
	address?: Address;
	services?: string[];
	latitude?: string;
	longitude?: string;
}

export interface AddressBranch {
	province: string;
	departament: string;
	floor: string;
	locality: string;
	number: number;
	street: string;
	tower: string;
	postalCode: number;
}

export interface BranchOCA {
	impositionCenterId: string;
	acronym: string;
	branchOffice: string;
	lat: string;
	long: string;
	phone: string;
	agencyType: string;
	officeHours: string;
	branchOfficeOca: string;
	services: Array<string>;
	address: AddressBranch;
}
export interface DestinationOCA {
	name: string;
	address: string;
	number: string;
	floor: string;
	locality: string;
	city: string;
	province: string;
	country: string;
	postal_code: number;
	phone: string;
}

export interface DescriptionStatusOCA {
	dispatched: string;
	received_by_post_office: string;
	in_transit: string;
	ready_for_pickup: string;
	delivered: string;
	failure: string;
	returned_to_sender: string;
}

export interface IGetOperationals {
	description: string;
	toBranch: boolean;
	originBranch: boolean;
	withVolume: boolean;
	withDeclaredValue: boolean;
	idOperational: string;
}

export interface OrderTracking {
	deliveryId: string;
	deliveryNumber: string;
}

export type CallbackFunction = (
	mainModel: any,
	othersModel?: any[]
) => string | number | boolean | Promise<string> | Promise<number> | Promise<boolean>;

export interface IColumnsConfig {
	columnName: string;
	dbPropertyName: string;
	defaultValue?: string;
	callbackValues?: CallbackFunction;
}

export interface IOthersModels {
	name: string;
	data: any;
}

export interface MailAttachment {
	filename: string;
	path?: string;
}

export interface IMailOptionsNodemailer {
	to: string[];
	subject: string;
	attachments?: MailAttachment[];
	html?: string;
	text?: string;
}

export interface PackageData {
	width: number;
	height: number;
	depth: number;
	weight: number;
	volume: number;
	price: number;
	length?: number;
	bulks?: number;
}

export interface ShippingSettingsToOperative {
	[key: string]: string;
}

export interface CreateShipmentResponse {
	success: boolean;
	orderNumber?: string;
	label?: string;
	error?: string;
}

export interface ReceiptData {
	fullName: string;
	firstName: string;
	lastName: string;
	cuil: string;
}

export interface ShippingAddress {
	impositionCenterId: string;
	province: string;
	locality: string;
	number: string;
	street: string;
	floor: string;
	apartment: string;
	postalCode: string;
}

export interface DataReceipt {
	storeName: string;
	orderNumber: number;
	purchaseDate?: string;
	recipient: {
		nameSurname: string;
		dni?: string;
		postalCode: string;
		street: string;
		city: string;
		province: string;
	};
	items?: {
		products: any[];
		subtotal: string;
		shippingCost: string;
		total: string;
		paymentMethod: unknown;
	};
	remitter?: {
		nameSurname: string;
		postalCode: number;
		province: string;
		country: string;
	};
	notes?: string;
	receiptSettings: ReceiptConfig;
	shippingName: string;
}

export enum CodeStatusOCAEnum {
	'PENDING' = '0',
	'CREATED' = '1',
	'CANCELLED' = '13'
}

export enum DescriptionStatusOCAEnum {
	'PENDING' = 'Sin estado',
	'CREATED' = 'Envio creado',
	'CANCELLED' = 'Cancelado'
}

export enum PanelCodes {
	SHIPMENT_SUCCESS = 'panel.order-shipment-success',
	SHIPMENT_FAILED = 'panel.order-shipment-failed',
	USER_NOT_FOUND = 'panel.user-not-found',
	ORDER_NOT_FOUND_IN_TN = 'panel.order-not-found-in-tn',
	ORDER_NOT_FOUND = 'panel.order-not-found',
	UNAUTHORIZED_TN = 'panel.order-unauthorized_tn',
	ORDER_NOT_FROM_OCA = 'panel.order-not-from-oca',
	FULFILL = 'panel.order-fulfill',
	ORDERS_NOT_FOUND_IN_DB = 'panel.orders-not-found-in-db',
	GET_ACCOUNT_SETTINGS = 'panel.get-account-settings'
}

export enum OnboardingCodes {
	CUIT_NOT_FOUND = 'onboarding.oca-cuit-not-found',
	INVALID_CREDENTIALS = 'onboarding.invalid-credentials',
	INITIAL_STATE = 'onboarding.initial-state',
	OPERATIONALS_NOT_FOUND = 'onboarding.operationals-not-found',
	ONBOARDING_AUTHENTICATED = 'onboarding.authenticated',
	INVALID_CUIT_OCA = 'onboarding.invalid-cuit-oca',
	ACCOUNT_NUMBER_NOT_FOUND = 'onboarding.invalid-account-number'
}

export enum GeneralCodes {
	USER_NOT_FOUND = 'error.user-not-found'
}

export enum Webhooks {
	'CREATED' = 'order/created'
}
