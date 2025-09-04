import { LangsTranslation } from 'tiendanube-sdk/dist/@types/tiendanube.interfaces';

export type MulterFile = { [fieldname: string]: Express.Multer.File[] };

interface Dimensions {
	width: number;
	height: number;
	depth: number;
}

export interface ItemsCart {
	id: number;
	product_id: number;
	name: string | LangsTranslation;
	sku: string | null;
	quantity: number;
	free_shipping: boolean;
	price: number;
	grams: number;
	dimensions: Dimensions;
}

export interface ItemsPackageData {
	name: string;
	price: number;
	quantity: number;
}

export interface StatusFilter {
	PENDING: string;
	CREATED: string;
	ON_ROUTE: string;
	CANCELED: string;
	DELIVERED: string;
	RETURNED: string;
	COLLECTED: string;
	AT_STORE: string;
	ERROR: string;
}

export interface PrintMethodBody {
	printMethod: string;
}
