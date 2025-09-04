import { Request, Response, NextFunction } from 'express';
import { hashData, unhashData } from '../lib/hash';

const validateUserAgent = (userAgent: string | undefined): boolean => {
	return !!userAgent && userAgent.includes('amazon');
};

export const verifyAmazonService = (req: Request, res: Response, next: NextFunction) => {
	const userAgent = req.headers['user-agent'];
	if (!userAgent) {
		return res.status(401).send('Unauthorized');
	}
	const userAgentLowerCase = userAgent.toLowerCase();
	if (!validateUserAgent(userAgentLowerCase)) {
		return res.status(403).send('Unauthorized');
	}
	return next();
};

export const handleTokenAmazonService = (req: Request, res: Response, next: NextFunction) => {
	const auth = req.headers.authorization;
	const userAgent = req.headers['user-agent']!.toLowerCase();
	const hash = auth?.split(' ')[1];
	if (!auth || !hash) {
		const hashedUserAgent = hashData(userAgent);
		return res.status(100).send(hashedUserAgent);
	}
	const unhashed = unhashData<string>(hash);
	if (!validateUserAgent(unhashed)) {
		return res.status(403).send('Unauthorized');
	}
	return next();
};
