import express, { Router } from 'express';
import { validateMiddleware } from 'conexa-core-server';
import controller from '../controllers/panel.controller';
import validations from '../validations/panel.validations';

const router: Router = express.Router();

router.get('/orders', controller.getOrders);
router.get('/order', validateMiddleware(validations.getOrder), controller.getOrderController);
router.put('/order', validateMiddleware(validations.editOrder), controller.editOrder);
router.post('/newOrders', validateMiddleware(validations.createOrders), controller.newCreateOrders);
router.post('/orders/cancel', validateMiddleware(validations.cancelOrders), controller.cancelOrders);
router.post('/orders/labels', controller.downloadsLabel);
router.get('/order/status', validateMiddleware(validations.statusOrder), controller.lastStatusOrder);
router.get('/receipt', validateMiddleware(validations.receipt), controller.getReceiptSettings);
router.put('/receipt', validateMiddleware(validations.receipt), controller.editReceiptSettings);

router.get('/account', validateMiddleware(validations.account), controller.getAccount);
router.get('/account/settings', validateMiddleware(validations.account), controller.getAccountSettings);
router.put('/account', validateMiddleware(validations.account), controller.editAccount);
router.post('/account', validateMiddleware(validations.authenticate), controller.getAccountLogin);

router.get('/print/settings', validateMiddleware(validations.print), controller.getPrintSettings);
router.put('/print/settings', validateMiddleware(validations.print), controller.editPrintSettings);
export default router;
