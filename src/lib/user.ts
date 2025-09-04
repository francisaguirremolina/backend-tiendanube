import { Logger } from 'conexa-core-server';
import { UserI, ShippingSettings, FilterOpeationals } from '../interfaces/user.interfaces';
import { DispatchSettings } from '../interfaces/onboarding.interfaces';
// eslint-disable-next-line import/no-cycle
import { getPendingOrdersByUser } from '../services/order.service';

const selectOperationals = (type: string, shippingSettings: ShippingSettings) => {
	const operationals: FilterOpeationals[] = [];
	const operativs: ShippingSettings = {};
	switch (type.toLocaleLowerCase()) {
		case 'home':
			Object.entries(shippingSettings).map(async ([key, value]) => {
				// home: doorToDoor, doorToStore
				const valueKey = key.split('To')[0];
				if (valueKey?.includes('door') && value) {
					operativs[key as keyof typeof operativs] = value;
					operationals.push({ key, value });
				}
			});
			break;
		case 'store':
			Object.entries(shippingSettings).map(async ([key, value]) => {
				// store: storeToDoor, storeToStore
				const valueKey = key.split('To')[0];
				if (valueKey?.includes('store') && value) {
					operativs[key as keyof typeof operativs] = value;
					operationals.push({ key, value });
				}
			});
			break;
		default:
			Logger.error(`type defaultDispatchType not found ${type}`);
			break;
	}
	return {
		shippingSettings: operativs,
		carrierOptions: operationals
	};
};
export const filterOpeationals = async (user: UserI) => {
	// verificar el tipo de defaultDispatchType
	const dispatchType = user.dispatchSettings.defaultDispatchType;
	const result = selectOperationals(dispatchType, user.shippingSettings);
	return result;
};

export const validateSettings = (user: UserI) => {
	const { dispatchSettings, shippingAddress, shippingSettings } = user;

	const pendingSettings = [];

	// SHIPPING ADDRESS SETTINGS
	const { address } = shippingAddress;

	delete address.floor;
	delete address.apartment;
	const addressValues = Object.values(address);
	const shippingAddressValues = Object.values(shippingAddress);

	if (!addressValues.every((value) => value) || !shippingAddressValues.every((value) => value)) pendingSettings.push('shippingAddress');

	// SHIPPING SETTINGS / DISPATCH SETTINGS
	switch (dispatchSettings.defaultDispatchType) {
		case 'store':
			if (!shippingSettings.storeToStore && !shippingSettings.storeToDoor) pendingSettings.push('shippingSettings');
			break;
		case 'home':
			if (!shippingSettings.doorToDoor && !shippingSettings.doorToStore) pendingSettings.push('shippingSettings');
			break;
		default:
			pendingSettings.push('dispatchSettings');
			break;
	}

	return pendingSettings;
};

export const validateDispatchSettings = async (user: UserI, dispatchSettings: DispatchSettings): Promise<boolean> => {
	const { defaultDispatchType } = dispatchSettings;
	const defaultDispatchTypeUser = user.dispatchSettings.defaultDispatchType;

	if (!defaultDispatchTypeUser || defaultDispatchTypeUser === defaultDispatchType) return true;

	const orders = await getPendingOrdersByUser(user.userId);

	return orders.length === 0;
};
