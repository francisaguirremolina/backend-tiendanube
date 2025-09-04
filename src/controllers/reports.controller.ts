import { catchAsync, Logger } from 'conexa-core-server';
import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { IMailOptionsNodemailer, IOthersModels } from 'oca-package/dist/interface/oca.interface';
import fs from 'fs';
import Papa from 'papaparse';
import { migrateShippingService } from '../services/tiendanube.service';
import { FilterOpeationals } from '../interfaces/user.interfaces';
import syncReports, { columnsConfig } from '../jobs/reportsJob';
import ApiError from '../lib/ApiError';
import { parseCsvToObject } from '../lib/labels';
import { getAndSendReports } from '../services/oca.service';
import { getOrdersByUsers } from '../services/order.service';
import { getTrackingWebhookService } from '../services/trackingWebhook.service';
import { getUsersByIds } from '../services/user.service';
import User from '../models/User';

const getReport = catchAsync(async (req: Request, res: Response) => {
	const { dateFrom, dateTo, isDetailAvailable } = req.body;
	const resultTrackingWebhook = await getTrackingWebhookService(dateFrom as string, dateTo as string);

	if (!isDetailAvailable) delete resultTrackingWebhook.trackingWebhookRequest;

	res.status(httpStatus.OK).json({
		success: true,
		message: 'Reporte obtenido correctamente.',
		data: resultTrackingWebhook
	});
});

const getReportByMerchant = catchAsync(async (req: Request, res: Response) => {
	const { userIds, emails } = req.body;

	const users = await getUsersByIds(userIds);

	if (!users) throw new ApiError(httpStatus.NOT_FOUND, 'error.users-not-found');

	const orders = await getOrdersByUsers(userIds);

	const othersModels: IOthersModels[] = [
		{
			name: 'orders',
			data: orders
		}
	];

	let mailOptions: IMailOptionsNodemailer | undefined;

	const lastId = userIds[userIds.length - 1];
	const idsExceptLast = userIds.slice(0, userIds.length - 1);
	const text = `Reportes de usuarios: ${idsExceptLast.join(', ')} y ${lastId}`;

	if (emails?.length > 0) {
		mailOptions = {
			to: emails,
			subject: 'Reporte de usuarios',
			text,
			attachments: [
				{
					filename: 'reporte_de_usuarios.csv'
				}
			]
		};
	}

	const reportCSV = await getAndSendReports(columnsConfig, users, othersModels, mailOptions);
	const report = parseCsvToObject(reportCSV);

	res.status(httpStatus.OK).json({
		success: true,
		message: 'Reporte obtenido correctamente.',
		data: report
	});
});

let syncRunning = false;

const buildReports = catchAsync(async (_req: Request, res: Response) => {
	res.status(httpStatus.OK).send('ok');
	if (!syncRunning) {
		syncRunning = true;
		await syncReports();
		syncRunning = false;
	}
});

type IFile = { Descripcion: string; NroCuenta: string; IdOperativa: string };
const processCsvFile = async (filePath: string) => {
	const fileContent = fs.readFileSync(filePath, 'utf8');
	const file: IFile[] = await new Promise((resolve, reject) => {
		Papa.parse(fileContent, {
			header: true,
			complete: (results) => {
				Logger.info(`------MIGRATION STARTED------`);
				resolve(results.data as IFile[]);
			},

			error: (error: any) => {
				Logger.debug('Error parsing CSV file:', error);
				reject(error);
			}
		});
	});

	if (file) {
		// eslint-disable-next-line no-restricted-syntax
		for await (const row of file) {
			let defaultDispatchType;
			if (row.Descripcion?.includes('door')) {
				defaultDispatchType = 'home';
			} else if (row.Descripcion?.includes('store')) {
				defaultDispatchType = 'store';
			} else {
				// eslint-disable-next-line no-continue
				continue;
			}
			const operativeName = row.Descripcion?.includes('door') ? 'doorToLocker' : 'storeToLocker';
			const user = await User.findOneAndUpdate(
				{ accountNumberOca: row.NroCuenta, 'dispatchSettings.defaultDispatchType': defaultDispatchType, lockerMigration: { $ne: true } },
				{ [`shippingSettings.${operativeName}`]: row.IdOperativa },
				{ new: true }
			);
			if (user) {
				const options: FilterOpeationals = {
					key: operativeName,
					value: row.IdOperativa
				};
				try {
					const migrationTNResult = await migrateShippingService(user, [options]);
					if (migrationTNResult) await User.updateOne({ userId: user.userId }, { lockerMigration: true });
				} catch (error) {
					Logger.error(JSON.stringify(error));
				}
			}
		}
		Logger.info(`------MIGRATION ENDING------`);
	}
};

const getReportToUpdateLockerOperatives = catchAsync(async (req: Request, res: Response) => {
	const { file } = req; // Multer coloca aquí el archivo subido

	if (file) {
		processCsvFile(file.path);
		res.status(200).json({ message: 'File processed successfully' });
	} else {
		res.status(400).json({ message: 'No file uploaded' });
	}
});

export default {
	getReport,
	getReportByMerchant,
	buildReports,
	getReportToUpdateLockerOperatives
};
