import express, { RequestHandler, Router } from 'express';
import { validateMiddleware } from 'conexa-core-server';
import multerFile from '../middlewares/multer.middleware';
import { handleTokenAmazonService, verifyAmazonService } from '../middlewares/amazon.middleware';
import validations from '../validations/reports.validation';
import controller from '../controllers/reports.controller';
import { verifyReportsToken } from '../middlewares/webhooks.middleware';

const router: Router = express.Router();

router.post('/tracking-webhooks', validateMiddleware(validations.trackingWebhook), verifyReportsToken, controller.getReport);
router.post('/merchant', validateMiddleware(validations.merchant), verifyReportsToken, controller.getReportByMerchant);
router.get('/generate-reports', [verifyAmazonService, handleTokenAmazonService], controller.buildReports);
router.post(
	'/migrate-operative-locker',
	[verifyReportsToken, multerFile.single('file') as unknown as RequestHandler],
	controller.getReportToUpdateLockerOperatives
);

export default router;
