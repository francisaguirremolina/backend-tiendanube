import express, { RequestHandler, Router } from 'express';
import { validateMiddleware } from 'conexa-core-server';
import validations from '../validations/onboarding.validation';
import controller from '../controllers/onboarding.controller';
import multerFile from '../middlewares/multer.middleware';

const router: Router = express.Router();
router.get('/initial-state', validateMiddleware(validations.initialState), controller.getInitialState);
router.get('/nearby-stores', validateMiddleware(validations.nearbyStore), controller.nearbyStores);
router.get('/nearby-stores-delivery', validateMiddleware(validations.nearbyStore), controller.nearbyStoresDelivery);

router.post('/new-auth', validateMiddleware(validations.authenticate), controller.newAuthenticate);
router.get('/get-operationals', validateMiddleware(validations.getOperationals), controller.getOperationals);

router.post(
	'/register',
	validateMiddleware(validations.register),
	multerFile.fields([
		{ name: 'inscriptionAFIP', maxCount: 1 },
		{ name: 'inscriptionIB', maxCount: 1 }
	]) as unknown as RequestHandler,
	controller.register
);
router.put('/user', validateMiddleware(validations.editMerchant), controller.editMerchant);
router.post('/create-shipping', validateMiddleware(validations.createShipping), controller.createShipping);
export default router;
