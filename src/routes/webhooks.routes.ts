import { validateMiddleware } from 'conexa-core-server';
import express, { Router } from 'express';
import controller from '../controllers/webhooks.controller';
import { verifyOcaToken } from '../middlewares/webhooks.middleware';
import validations from '../validations/webhooks.validation';

const router: Router = express.Router();

router.post('/tiendanube', validateMiddleware(validations.orderTiendanube), controller.orderTiendanube);
router.post('/rates', controller.getRates);
router.post('/webhooksoca', validateMiddleware(validations.webhooksOCA), verifyOcaToken, controller.webhooksOCA);

export default router;
