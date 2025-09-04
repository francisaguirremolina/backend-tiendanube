// interfaces instanceadas
import { ShippingSettings, DispatchSettings, Remitter, Office } from '../interfaces/onboarding.interfaces';
import { ReceiptSettings } from '../interfaces/user.interfaces';
import { StatusFilter } from '../interfaces/common.interfaces';
import { DescriptionStatusOCA } from '../interfaces/oca.interfaces';

const shippingSettingsI: ShippingSettings = {
	doorToDoor: '0',
	doorToStore: '0',
	storeToStore: '0',
	storeToDoor: '0'
};

const dispatchSettingsI: DispatchSettings = {
	defaultStoreId: '',
	defaultDispatchType: 'store',
	defaultTimeRange: '1',
	activeDays: [
		{ day: 1, active: true },
		{ day: 2, active: true },
		{ day: 3, active: true },
		{ day: 4, active: true },
		{ day: 5, active: true }
	]
};

const remitterI: Remitter = {
	firstName: '',
	lastName: '',
	companyName: '',
	cuit: '',
	address: {
		province: '',
		locality: '',
		number: '',
		street: '',
		floor: '',
		apartment: '',
		postalCode: ''
	}
};

const officeI: Office = {
	impositionCenterId: '',
	sigla: '',
	sucursal: '',
	lat: '',
	long: '',
	phone: '',
	agencyType: '',
	officeHours: '',
	sucursalOca: '',
	services: [],
	address: {
		province: '',
		departament: '',
		floor: '',
		locality: '',
		number: 0,
		street: '',
		tower: '',
		postalCode: 0
	}
};
// statusFRONT-statusTN
const statusMapOCA: any = {
	'0': 'PENDING-',
	'1': 'CREATED-dispatched',
	'2': 'COLLECTED-received_by_post_office',
	'3': 'ON_ROUTE-in_transit',
	'4': 'ON_ROUTE-in_transit',
	'5': 'ON_ROUTE-in_transit',
	'6': 'ON_ROUTE-in_transit',
	'7': 'AT_STORE-ready_for_pickup',
	'8': 'ON_ROUTE-in_transit',
	'9': 'ON_ROUTE-in_transit',
	'10': 'DELIVERED-delivered',
	'11': 'ERROR-failure',
	'12': 'RETURNED-returned_to_sender',
	'13': 'ERROR-failure'
};

const descriptionStatusOCA: DescriptionStatusOCA = {
	dispatched: 'Tu pedido se encuentra en manos del repartidor.',
	received_by_post_office: 'El paquete ha sido recibido por el transportista.',
	in_transit: 'Tu pedido está próximo a ser entregado.',
	ready_for_pickup: 'El paquete está listo para ser retirado.',
	delivered: 'Tu pedido fue entregado.',
	failure: 'Tu pedido no pudo ser entregado.',
	returned_to_sender: 'El paquete ha sido devuelto al remitente.'
};

const statusFilter: StatusFilter = {
	PENDING: '0',
	CREATED: '1',
	ON_ROUTE: '3',
	CANCELED: '12',
	DELIVERED: '10',
	RETURNED: '12',
	COLLECTED: '2',
	AT_STORE: '7',
	ERROR: '13'
};

const numberStatusOCA: string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];

const statusNotConsidered: string[] = ['0', '1', '4'];

export const resultCancelOrders = {
	'130': 'panel.error-order-has-been-canceled'
};
const receiptSettingsI: ReceiptSettings = {
	isReceiptActive: false,
	receiptConfig: {
		isOrderInfoIncluded: false,
		isRemitterIncluded: false,
		isNotesIncluded: false,
		isClientIdIncluded: false
	}
};

export const ShippingConst = {
	doorToDoor: 'Puerta a Puerta',
	doorToStore: 'Puerta a Sucursal',
	storeToDoor: 'Sucursal a Puerta',
	storeToStore: 'Sucursal a Sucursal',
	doorToLocker: 'Puerta a Locker',
	storeToLocker: 'Sucursal a Locker'
};
export const URL_SUBSCRIBE_WEBHOOK_OCA_PROD = 'http://www6.oca.com.ar/apinovedadesclientes/apinovedades/suscribir';
export const URL_SUBSCRIBE_WEBHOOK_OCA_TEST = 'http://www6.oca.com.ar/apinovedadesclientes_test/apinovedades/suscribir';
export const URL_UNSUBSCRIBE_WEBHOOK_OCA_PROD = 'http://www6.oca.com.ar/apinovedadesclientes/apinovedades/desuscribir';
export const URL_UNSUBSCRIBE_WEBHOOK_OCA_TEST = 'http://www6.oca.com.ar/apinovedadesclientes_test/apinovedades/desuscribir';
export {
	shippingSettingsI,
	dispatchSettingsI,
	remitterI,
	officeI,
	statusMapOCA,
	descriptionStatusOCA,
	statusFilter,
	numberStatusOCA,
	receiptSettingsI,
	statusNotConsidered
};

export const DEFAULT_BULKS = 1;
export const MAX_VOLUME = 400;

export enum ErrorCodeMessage {
	'INVALID_ORIGIN_SUCURSAL' = 'panel.origin-not-enabled',
	'INVALID_DESTINATION_SUCURSAL' = 'panel.destination-not-enabled',
	'INVALID_OPERATIVE' = 'panel.operational-out-of-date'
}

export enum ErrorMessage {
	'INVALID_ORIGIN_SUCURSAL' = 'Sucursal de origen no habilitada',
	'INVALID_DESTINATION_SUCURSAL' = 'Sucursal de destino no habilitada',
	'INVALID_OPERATIVE' = 'Operativa fuera de vigencia'
}

export const ShippingSettingsDestination = ['doorToDoor', 'storeToDoor'];
export const ShippingSettingsOrigin = ['storeToDoor', 'storeToStore', 'storeToLocker'];
export const ShippingSettingsOptions = ['doorToDoor', 'doorToStore', 'storeToDoor', 'storeToStore'];

export const TrackingURL = 'https://www.oca.com.ar/Seguimiento/Paquetes';

export const Client = 'OCA';

export const printSettings = [
	{ name: 'ZPL (Zebra)', value: 'zpl' },
	{ name: 'PDF', value: 'pdf' }
];
