import { Request, Response } from 'express';
import { getAccessToken, TiendanubeSDK } from 'tiendanube-sdk';
import { catchAsync, Logger } from 'conexa-core-server';
import { updateOrCreateUser, updateStoreData } from '../services/user.service';
import config from '../config/config';
import { suscribeWebhooks } from '../services/tiendanube.service';

const auth = catchAsync(async (req: Request, res: Response) => {
	const { code } = req.query;

	const response = await getAccessToken(code as string);
	const { accessToken, userId } = response;

	if (!accessToken) throw new Error('Error getting access token');

	const Tiendanube = new TiendanubeSDK(userId, accessToken);
	Logger.info(`Tiendanube access token: ${accessToken}`);

	const user = await updateOrCreateUser(userId, accessToken);
	if (!user) throw new Error('User not found');

	const storeData = await Tiendanube.Store.getStoreInfo();
	await updateStoreData(userId, storeData);

	await suscribeWebhooks(user);

	return res.redirect(`${config.frontend.url}/tiendanube/welcome/?userId=${user.userId}`);
});

export default auth;
