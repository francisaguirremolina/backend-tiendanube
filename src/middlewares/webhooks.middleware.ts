import { Logger } from 'conexa-core-server';
import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import config from '../config/config';

const verifyOcaToken = (req: Request, res: Response, next: NextFunction) => {
	const { token } = req.headers;

	if (!token) {
		Logger.error('Header token not found');
		return res.status(httpStatus.UNAUTHORIZED).json({
			success: true,
			code: 'webhooks.error-webhooks-unauthorized'
		});
	}
	const status = config.tokenHeader === token;
	if (status) return next();

	return res.status(httpStatus.UNAUTHORIZED).json({
		success: status,
		code: 'webhooks.error-webhooks-unauthorized'
	});
};
const verifyReportsToken = (req: Request, res: Response, next: NextFunction) => {
	const { token } = req.headers;

	if (!token) {
		Logger.error('Header token not found');
		return res.status(httpStatus.UNAUTHORIZED).json({
			success: true,
			code: 'reports.error-reports-unauthorized'
		});
	}
	const status = config.reportTokenHeader === token;
	if (status) return next();

	return res.status(httpStatus.UNAUTHORIZED).json({
		success: status,
		code: 'reports.error-reports-unauthorized'
	});
};

export { verifyOcaToken, verifyReportsToken };
