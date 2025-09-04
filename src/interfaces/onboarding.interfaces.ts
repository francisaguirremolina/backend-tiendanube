interface ActiveDay {
	day: number;
	active: boolean;
}

type ActiveDays = Array<ActiveDay>;

interface AddressOffice {
	province: string;
	departament: string;
	floor: string;
	locality: string;
	number: number;
	street: string;
	tower: string;
	postalCode: number;
}
export interface DispatchSettings {
	defaultStoreId: string;
	defaultDispatchType: string;
	defaultTimeRange: 'morning' | 'store' | string;
	activeDays: ActiveDays;
}

export interface PackageSettings {
	width: number;
	height: number;
	length: number;
	bulks?: string;
}

export interface ShippingSettings {
	doorToDoor: string;
	doorToStore: string;
	storeToStore: string;
	storeToDoor: string;
}

export interface Address {
	province: string;
	locality: string;
	number: string;
	street: string;
	floor: string;
	apartment: string;
	postalCode: string;
}

export interface Remitter {
	firstName: string;
	lastName: string;
	companyName: string;
	cuit: string;
	address: Address;
}

export interface Office {
	impositionCenterId: string;
	sigla: string;
	sucursal: string;
	lat: string;
	long: string;
	phone: string;
	agencyType: string;
	officeHours: string;
	sucursalOca: string;
	services: [];
	address: AddressOffice;
}
