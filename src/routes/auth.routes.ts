import express, { Router } from 'express';
import { validateMiddleware } from 'conexa-core-server';
import controller from '../controllers/auth.controller';
import validations from '../validations/auth.validation';

const router: Router = express.Router();

router.get('/', validateMiddleware(validations), controller);

export default router;
