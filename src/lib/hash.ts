/**
 * Encodes data and returns an encoded representation.
 *
 * @param {unknown} data - The data to be encoded.
 * @returns {string} The encoded representation of the data.
 */
export function hashData(data: unknown): string {
	return Buffer.from(JSON.stringify({ data })).toString('base64');
}

/**
 * Decodes an encoded representation and returns the original data.
 *
 * @param {string} reference - The encoded representation of the data.
 * @returns {T | undefined} The original data, or undefined if an error occurs during decoding or parsing.
 * @template T - The type of the original data.
 */
export function unhashData<T>(reference: string): T | undefined {
	if (!reference) return undefined;
	const buffer = Buffer.from(reference, 'base64').toString('utf8');
	try {
		const { data } = JSON.parse(buffer);
		return data as T;
	} catch (error) {
		return undefined;
	}
}
