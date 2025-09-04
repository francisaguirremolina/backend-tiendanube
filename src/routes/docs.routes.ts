import express, { RequestHandler, Router } from 'express';
import swaggerUi from 'swagger-ui-express';
// import swaggerDocument from '../docs/swagger-collection.json' assert { type: 'json' };

const router: Router = express.Router();

router.use('/', swaggerUi.serve as unknown as RequestHandler);
// router.get('/', swaggerUi.setup(swaggerDocument));

export default router;
