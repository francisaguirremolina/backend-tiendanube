export async function generateRandomString(length: number): Promise<string> {
	return new Promise<string>((resolve) => {
		const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
		let result = '';

		// eslint-disable-next-line no-plusplus
		for (let i = 0; i < length; i++) {
			const randomIndex = Math.floor(Math.random() * characters.length);
			result += characters.charAt(randomIndex);
		}

		resolve(result);
	});
}
