import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { Logger } from 'conexa-core-server';
import { DataReceipt } from '../interfaces/oca.interfaces';
import { ReceiptConfig } from '../interfaces/user.interfaces';
import { generateReceipt } from '../lib/pdf';

describe('generateReceipt', () => {
	// should generate a receipt with all the provided data
	it('should generate a receipt with all the provided data when all data is provided', () => {
		const dataReceipt: DataReceipt = {
			storeName: 'Example Store',
			orderNumber: 12345,
			purchaseDate: '2022-01-01',
			recipient: {
				nameSurname: 'John Doe',
				dni: '123456789',
				postalCode: '12345',
				street: '123 Main St',
				city: 'New York',
				province: 'NY'
			},
			items: {
				products: [
					{ name: 'Product 1', price: 10 },
					{ name: 'Product 2', price: 20 }
				],
				subtotal: '30',
				shippingCost: '5',
				total: '35',
				paymentMethod: 'Credit Card'
			},
			remitter: {
				nameSurname: 'Jane Smith',
				postalCode: 54321,
				province: 'CA',
				country: 'USA'
			},
			notes: 'Thank you for your purchase!',
			receiptSettings: {
				isOrderInfoIncluded: true,
				isRemitterIncluded: true,
				isNotesIncluded: true,
				isClientIdIncluded: true
			},
			shippingName: 'Standard Shipping'
		};

		const receiptConfig: ReceiptConfig = {
			isOrderInfoIncluded: true,
			isRemitterIncluded: true,
			isNotesIncluded: true,
			isClientIdIncluded: true
		};

		return generateReceipt(dataReceipt, receiptConfig).then((result) => {
			expect(result).toBeDefined();
			expect(result).toString();
		});
	});

	// should generate a receipt with empty items if no products are provided
	it('should generate a receipt with empty items when no products are provided', () => {
		const dataReceipt: DataReceipt = {
			storeName: 'Example Store',
			orderNumber: 12345,
			purchaseDate: '2022-01-01',
			recipient: {
				nameSurname: 'John Doe',
				dni: '123456789',
				postalCode: '12345',
				street: '123 Main St',
				city: 'New York',
				province: 'NY'
			},
			items: {
				products: [],
				subtotal: '0',
				shippingCost: '5',
				total: '5',
				paymentMethod: 'Credit Card'
			},
			remitter: {
				nameSurname: 'Jane Smith',
				postalCode: 54321,
				province: 'CA',
				country: 'USA'
			},
			notes: 'Thank you for your purchase!',
			receiptSettings: {
				isOrderInfoIncluded: true,
				isRemitterIncluded: true,
				isNotesIncluded: true,
				isClientIdIncluded: true
			},
			shippingName: 'Standard Shipping'
		};

		const receiptConfig: ReceiptConfig = {
			isOrderInfoIncluded: true,
			isRemitterIncluded: true,
			isNotesIncluded: true,
			isClientIdIncluded: true
		};

		return generateReceipt(dataReceipt, receiptConfig).then((result) => {
			expect(result).toBeDefined();
			expect(result).toString();
		});
	});

	it('viewPdf', async () => {
		const dataReceipt: DataReceipt = {
			storeName: 'Example Store',
			orderNumber: 12345,
			purchaseDate: '2022-01-01',
			recipient: {
				nameSurname: 'John Doe',
				dni: '123456789',
				postalCode: '12345',
				street: '123 Main St',
				city: 'New York',
				province: 'NY'
			},
			items: {
				products: [],
				subtotal: '0',
				shippingCost: '5',
				total: '5',
				paymentMethod: 'Credit Card'
			},
			remitter: {
				nameSurname: 'Jane Smith',
				postalCode: 54321,
				province: 'CA',
				country: 'USA'
			},
			notes: 'Thank you for your purchase!',
			receiptSettings: {
				isOrderInfoIncluded: true,
				isRemitterIncluded: true,
				isNotesIncluded: true,
				isClientIdIncluded: true
			},
			shippingName: 'Standard Shipping'
		};

		const receiptConfig: ReceiptConfig = {
			isOrderInfoIncluded: true,
			isRemitterIncluded: true,
			isNotesIncluded: true,
			isClientIdIncluded: true
		};

		const pdfData = await generateReceipt(dataReceipt, receiptConfig);

		expect(pdfData).toBeDefined();
		const tempFilePath = path.join(__dirname, 'receipt-test.pdf');
		try {
			// eslint-disable-next-line security/detect-non-literal-fs-filename
			fs.unlinkSync(tempFilePath);
		} catch (errorTwo) {
			//
		}
		fs.writeFileSync(tempFilePath, Buffer.from(pdfData!, 'base64'));

		expect(fs.existsSync(tempFilePath)).toBe(true);

		const openCommand = `start "" "${tempFilePath}"`;

		exec(openCommand, (error, _stdout, stderr) => {
			if (error) {
				Logger.error(`Error al abrir el archivo PDF: ${error.message}`);
				return;
			}
			if (stderr) {
				Logger.error(`Error al abrir el archivo PDF: ${stderr}`);
				return;
			}
			try {
				// eslint-disable-next-line security/detect-non-literal-fs-filename
				setTimeout(() => {
					fs.unlinkSync(tempFilePath);
				}, 5_000);
			} catch (errorTwo) {
				//
			}
		});
	});
});
