import CryptoJS from 'crypto-js';
import config from '../config/config';

function encryptString(dataString: string): string {
	return CryptoJS.AES.encrypt(dataString, config.cryptojsKey).toString();
}

function decryptString(encrypted: string): string {
	return CryptoJS.AES.decrypt(encrypted, config.cryptojsKey).toString(CryptoJS.enc.Utf8);
}

export function set(data: unknown): string {
	return encryptString(JSON.stringify({ data }));
}

export function get(encrypted: string) {
	try {
		const { data } = JSON.parse(decryptString(encrypted));
		return data;
	} catch (error) {
		return encrypted;
	}
}
