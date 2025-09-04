/* eslint-disable @typescript-eslint/no-unused-vars */
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import httpStatus from 'http-status';
import { Logger } from 'conexa-core-server';

import config from '../config/config';
import ApiError from '../lib/ApiError';

export const errorConverter = (err: any, _req: Request, _res: Response, next: any) => {
	let error = err;
	if (!(error instanceof ApiError)) {
		const statusCode = error.statusCode || error instanceof mongoose.Error ? httpStatus.BAD_REQUEST : httpStatus.INTERNAL_SERVER_ERROR;
		const message: string = error.message || `${httpStatus[statusCode]}`;
		error = new ApiError(statusCode, message, false, err.stack);
	}
	next(error);
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err: ApiError, _req: Request, res: Response, _next: any) => {
	let { statusCode, message } = err;
	const { success } = err;
	if (config.env === 'production' && !err.isOperational) {
		statusCode = httpStatus.INTERNAL_SERVER_ERROR;
		message = 'internal-server-error';
	}

	res.locals['errorMessage'] = err.message;

	const response = {
		success,
		statusCode,
		code: message || 'unknown-error',
		...(config.env === 'development' && { stack: err.stack })
	};

	Logger.debug(err);

	res.status(statusCode).send(response);
};
