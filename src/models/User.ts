import mongoose from 'mongoose';
import toJSON from '../lib/toJSON/toJSON';
import { UserIDoc, UserIModel } from '../interfaces/user.interfaces';
import { get, set } from '../lib/db.utils';

const userSchema = new mongoose.Schema<UserIDoc, UserIModel>(
	{
		// Tiendanube User ID
		userId: {
			type: String,
			required: true,
			index: true
		},

		// Tiendanube Shipping ID
		carrierId: Number,

		// Tiendanube Access Token
		accessToken: {
			type: String,
			get,
			set
		},

		// Tiendanube Store Data
		storeData: Object,

		// Client Auth
		apiKey: {
			type: String,
			get,
			set
		},

		// user Oca
		username: String,

		// Pass OCA
		password: {
			type: String,
			get,
			set
		},

		// Account Number Oca
		accountNumberOca: String,

		// Dates
		dateModified: Date,
		dateCreated: Date,

		// Token generated for Cookie
		cookieToken: {
			type: String,
			get,
			set
		},

		packageSettings: Object,

		// dispatch setting/info
		dispatchSettings: Object,

		// shipping setting/info PaP/PaS/SaP/SaS
		shippingSettings: Object,

		sendDataOCA: Boolean,

		// shipping address
		shippingAddress: Object,

		printReceipt: Boolean,

		receiptSettings: Object,

		cuit: String,

		lockerMigration: {
			type: Boolean
		},
		printMethod: {
			type: String,
			enum: ['PDF', 'ZPL'],
			default: 'PDF'
		}
	},
	{
		timestamps: true
	}
);

// Add plugin that converts mongoose to json
userSchema.plugin(toJSON);

const User = mongoose.model<UserIDoc, UserIModel>('User', userSchema);

export default User;
