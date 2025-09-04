import { Logger, catchAsync } from 'conexa-core-server';
import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { mergeSettings } from '../lib/format';
import * as constants from '../const/empties';
import { MulterFile } from '../interfaces/index';
import { GeneralCodes, OnboardingCodes } from '../interfaces/oca.interfaces';
import ApiError from '../lib/ApiError';
import { updateCuit } from '../lib/oca';
import { filterOpeationals, validateDispatchSettings } from '../lib/user';
import { formDataEmail } from '../services/emailing.service';
import {
	getAccountNumberOca,
	getBranchOfficeDelivery,
	getNearbyStores,
	getOperationalByUser,
	getOperationalByUserTN,
	subscribeWebhookService,
	unSubscribeWebhookService
} from '../services/oca.service';
import { createShippingService, suscribeWebhooks } from '../services/tiendanube.service';
import { getUser, updateUser } from '../services/user.service';

const getInitialState = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;

	const user = await getUser(userId as string);
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	if (!user) throw new ApiError(httpStatus.NOT_FOUND, GeneralCodes.USER_NOT_FOUND);

	const { shippingSettingsI, dispatchSettingsI, remitterI } = constants;

	await user.save();

	await updateCuit(user);

	remitterI.cuit = user.cuit || '';

	return res.status(httpStatus.OK).json({
		success: true,
		code: OnboardingCodes.INITIAL_STATE,
		alertDisabled: true,
		data: {
			userId: user?.userId || '',
			storeName: user?.storeData['name'].es || '',
			storeUrl: user?.storeData['url_with_protocol'] || '',
			printReceipt: user?.printReceipt || '',
			dispatchSettings: user?.dispatchSettings || dispatchSettingsI,
			shippingSettings: user?.shippingSettings || shippingSettingsI,
			remitter: user?.shippingAddress || remitterI
		}
	});
});

const register = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const user = await getUser(userId as string);
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');

	const { inscriptionAFIP, inscriptionIB } = req.files as MulterFile;
	if (!inscriptionAFIP) {
		Logger.error(JSON.stringify(inscriptionAFIP));
		throw new ApiError(httpStatus.BAD_REQUEST, 'onboarding.register-invalid-format-AFIP');
	}
	if (!inscriptionIB) {
		Logger.error(JSON.stringify(inscriptionIB));
		throw new ApiError(httpStatus.BAD_REQUEST, 'onboarding.register-invalid-format-IB');
	}
	const { personalData, store } = req.body;
	const files = [...inscriptionAFIP, ...inscriptionIB];
	const merchant = JSON.parse(store);
	merchant.storeUrl = user.storeData['url_with_protocol'];

	await formDataEmail({ files, personalData, store: JSON.stringify(merchant) });

	user.sendDataOCA = true;
	await user.save();

	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.register'
	});
});

const nearbyStores = catchAsync(async (req: Request, res: Response) => {
	const { userId, postalCode } = req.query;

	const user = await getUser(userId as string);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	const getOffices = await getNearbyStores(Number(postalCode));

	if (!getOffices) throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.branches-not-found');

	Logger.info(`@@@ Obtaining the nearby stores with the cp ${postalCode}`);
	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.nearby-stores',
		data: getOffices
	});
});

const nearbyStoresDelivery = catchAsync(async (req: Request, res: Response) => {
	const { userId, postalCode } = req.query;

	const user = await getUser(userId as string);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	const getOffices = await getBranchOfficeDelivery(Number(postalCode));
	if (!getOffices) throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.branches-not-found');

	Logger.info(`@@@ Obtaining the nearby stores with the cp ${postalCode}`);
	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.nearby-stores',
		data: getOffices
	});
});

const editMerchant = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { printReceipt, dispatchSettings, shippingSettings, remitter } = req.body;

	const user = await getUser(userId as string);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	if (dispatchSettings) {
		const validateUpdateDispatchSetting: boolean = await validateDispatchSettings(user, dispatchSettings);
		if (!validateUpdateDispatchSetting) {
			throw new ApiError(httpStatus.BAD_REQUEST, 'onboarding.pending-orders');
		}
	}

	await updateCuit(user);

	if (remitter?.companyName?.includes('&lt;')) remitter.companyName = remitter.companyName.replace(/&lt;/g, '<');

	const { shippingSettingsI, dispatchSettingsI, remitterI } = constants;
	const data = {
		printReceipt: printReceipt != null ? printReceipt : user.printReceipt,
		dispatchSettings: mergeSettings(dispatchSettingsI, user.dispatchSettings, dispatchSettings),
		shippingSettings: mergeSettings(shippingSettingsI, user.shippingSettings, shippingSettings),
		shippingAddress: mergeSettings(remitterI, user.shippingAddress, remitter)
	};

	await updateUser(userId as string, data);

	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.updated-merchant'
	});
});

const createShipping = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const user = await getUser(userId as string);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');
	Logger.info(`@@@ Get user by ID ${userId} @@@`);

	await suscribeWebhooks(user);

	// filtrar operativas que tenemosevent
	const filter = await filterOpeationals(user);
	user.shippingSettings = filter.shippingSettings;
	await user.save();

	// crear shipping en funcion de las operativas seteadas
	await createShippingService(userId as string, filter.carrierOptions);

	// user.shippingSettings = operativas
	Logger.info(`@@@ create shipping service TN ${userId}@@@`);

	await unSubscribeWebhookService(user.accountNumberOca);

	await subscribeWebhookService(user.accountNumberOca);
	return res.status(httpStatus.OK).json({
		success: true,
		message: 'Create Shipping Service successfully',
		code: 'onboarding.create-shipping-service'
	});
});

const newAuthenticate = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;
	const { email, password, accountNumber } = req.body;

	const user = await getUser(userId as string);
	Logger.info(`@@@ Get user by ID ${userId} @@@`);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, GeneralCodes.USER_NOT_FOUND);

	const validAccountNumberOca = await getAccountNumberOca(email, password);
	if (!validAccountNumberOca || validAccountNumberOca !== accountNumber)
		throw new ApiError(httpStatus.FORBIDDEN, OnboardingCodes.INVALID_CREDENTIALS);

	const operationalUser = await getOperationalByUser(email, password);
	Logger.info(`@@@ Get operationals by user ${email} @@@`);
	if (!operationalUser) throw new ApiError(httpStatus.FORBIDDEN, OnboardingCodes.OPERATIONALS_NOT_FOUND);

	user.shippingSettings = constants.shippingSettingsI;
	user.username = email;
	user.accountNumberOca = accountNumber;
	user.password = password;
	user.receiptSettings = constants.receiptSettingsI;

	await user.save();

	await updateCuit(user, true);

	return res.status(httpStatus.OK).json({
		success: true,
		code: OnboardingCodes.ONBOARDING_AUTHENTICATED
	});
});

const getOperationals = catchAsync(async (req: Request, res: Response) => {
	const { userId } = req.query;

	const user = await getUser(userId as string);
	Logger.info(`@@@ Get user by ID ${userId} @@@`);
	if (!user) throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');

	// Obtención de operativas.
	const operationalUser = await getOperationalByUserTN(user.username, user.password);
	Logger.info(`@@@ Get operationals by user ${user.username} @@@`);
	if (!operationalUser) throw new ApiError(httpStatus.NOT_FOUND, 'onboarding.operationals-not-found');

	return res.status(httpStatus.OK).json({
		success: true,
		code: 'onboarding.authenticated',
		data: operationalUser
	});
});

export default {
	getInitialState,
	newAuthenticate,
	nearbyStores,
	nearbyStoresDelivery,
	editMerchant,
	createShipping,
	register,
	getOperationals
};
