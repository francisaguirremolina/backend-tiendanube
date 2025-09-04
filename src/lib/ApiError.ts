class ApiError extends Error {
	success: boolean;

	statusCode: number;

	isOperational?: boolean;

	override stack?: string;

	constructor(statusCode: number, message: string, isOperational = true, stack = '') {
		super(message);
		this.statusCode = statusCode;
		this.isOperational = isOperational;
		this.success = false;

		if (stack) {
			this.stack = stack;
		} else {
			Error.captureStackTrace(this, this.constructor);
		}
	}
}

export default ApiError;
