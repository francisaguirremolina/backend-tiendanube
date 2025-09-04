import { Logger } from 'conexa-core-server';
import multer from 'multer';
import { randomUUID } from 'crypto';

const FILESIZE = 20000000;

const storage = multer.diskStorage({
	destination(_req, _file, cb) {
		cb(null, 'src/uploads/');
	},
	filename(req, _file, cb) {
		if (_file.originalname.includes('.xlsx') || _file.originalname.includes('.csv')) {
			cb(null, `${randomUUID()}.csv`);
		} else {
			cb(null, `${req.query['userId']}_${Date.now()}.pdf`);
		}
	}
});

const uploadFilter = (_req: any, file: any, cb: any) => {
	try {
		const allowedMimeTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'];
		if (allowedMimeTypes.includes(file.mimetype)) {
			cb(null, true);
		} else {
			cb(null, false);
		}
	} catch (error) {
		Logger.error(`Error in uploadFilter: ${error}`);
	}
};

/**
 * Config object multer
 */
const multerFile = multer({
	fileFilter: uploadFilter,
	limits: { fileSize: FILESIZE },
	storage
});

export default multerFile;
