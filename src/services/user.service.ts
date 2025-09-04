import httpStatus from 'http-status';
import User from '../models/User';
import ApiError from '../lib/ApiError';
import { UpdateUserBody, UserIDoc, AuthoredUser, OcaUser } from '../interfaces/user.interfaces';

/**
 * Create a user
 * @param {AuthoredUser} userBody
 * @returns {Promise<UserIDoc>}
 */
export const createUser = async (userBody: AuthoredUser): Promise<UserIDoc> => {
	return User.create(userBody);
};

/**
 * Query for users
 * @param {Object} filter - Mongo filter
 * @param {Object} options - Query options
 * @returns {Promise<QueryResult>}
 */
// export const queryUsers = async (filter: Record<string, any>, options: IOptions): Promise<QueryResult> => {
//   const users = await User.paginate(filter, options);
//   return users;
// };

/**
 * Get user by id
 * @param {string} id
 * @returns {Promise<UserIDoc | null>}
 */
export const getUser = async (id: string): Promise<UserIDoc | null> => User.findOne({ userId: id });

/**
 * Get user by id
 * @param {string} id
 * @returns {Promise<UserIDocll>}
 */
export const getUserOrError = async (id: string): Promise<UserIDoc> => {
	const user = await User.findOne({ userId: id });
	if (!user) {
		throw new ApiError(httpStatus.NOT_FOUND, 'error.user-not-found');
	}
	return user;
};

/**
 * Get all users
 * @returns {Promise<UserIDoc[] | []>}
 */

export const getUsers = async (from?: Date): Promise<UserIDoc[] | []> => {
	const filter = from ? { createdAt: { $gte: from } } : {};
	return User.find(filter);
};

/**
 * Get users by ids
 * @returns {Promise<UserIDoc[] | []>}
 */

export const getUsersByIds = async (userIds: string[]): Promise<UserIDoc[] | []> => {
	return User.find({ userId: { $in: userIds } });
};

/**
 * Get user by OCA data
 * @param {OcaUser} ocaUser
 * @returns {Promise<UserIDoc | null>}
 */
export const getOcaUser = async (ocaUser: OcaUser): Promise<UserIDoc | null> => User.findOne(ocaUser);

/**
 * Update user
 * @param {string} userId
 * @param {UpdateUserBody} updateBody
 * @returns {Promise<UserIDoc | null>}
 */
export const updateUser = async (userId: string, updateBody: UpdateUserBody): Promise<UserIDoc | null> => {
	const user = await getUserOrError(userId);
	try {
		Object.assign(user, updateBody);
		await user.save();
		return user;
	} catch (error) {
		throw new ApiError(httpStatus.BAD_REQUEST, 'onboarding.account-config-failure');
	}
};

/**
 * Delete user by id
 * @param {string} userId
 * @returns {Promise<UserIDoc | null>}
 */
export const deleteUser = async (userId: string): Promise<UserIDoc | null> => {
	const user = await getUserOrError(userId);
	await user.remove();
	return user;
};

/**
 * Update store data
 * @param {string} userId
 * @param {Object} storeData
 */

export const updateStoreData = async (userId: string, storeData: object): Promise<UserIDoc | null> => {
	const user = await getUserOrError(userId);

	user.storeData = storeData;
	await user.save();
	return user;
};

/**
 * Update or create user
 * @param {string} userId
 * @param {Object} updateBody
 * @returns {Promise<UserIDoc | null>}
 */

export const updateOrCreateUser = async (userId: string, accessToken: string): Promise<UserIDoc | null> => {
	const user = await getUser(userId);
	if (!user) {
		return createUser({ accessToken, userId });
	}
	return updateUser(userId, { accessToken });
};

export default {
	createUser,
	getUser,
	getUsers,
	updateUser,
	deleteUser,
	updateStoreData,
	updateOrCreateUser,
	getOcaUser
};
