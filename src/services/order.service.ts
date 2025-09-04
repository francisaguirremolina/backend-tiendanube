/* eslint-disable */
import httpStatus from 'http-status';
import { TiendanubeTypes } from 'tiendanube-sdk';
import { PipelineStage } from 'mongoose';
import { DEFAULT_BULKS, statusFilter, statusMapOCA } from '../const/empties';
import { OrderI } from '../interfaces';
import { CodeStatusOCAEnum, DataReceipt } from '../interfaces/oca.interfaces';
import { OrderDoc } from '../interfaces/order.interfaces';
import { ReceiptConfig, UserIDoc } from '../interfaces/user.interfaces';
import ApiError from '../lib/ApiError';
import { formatItems } from '../lib/orders';
import Order from '../models/Order';
/**
 * Create a user
 * @param {AuthoredUser} userBody
 * @returns {Promise<OrderI.OrderDoc>}
 */
export const saveOrder = async (orderData: TiendanubeTypes.Order): Promise<OrderI.OrderDoc> => {
  return Order.create({
    userId: orderData.store_id,
    orderId: orderData.id,
    orderData,
  });
};

/**
 * Get order by id
 * @param {string} id
 * @returns {Promise<OrderI.OrderDoc | null>}
 */
export const getOrder = async (id: string): Promise<OrderI.OrderDoc | null> => Order.findOne({ orderId: id });

/**
 * Update order
 * @param {string} orderId
 * @param {UpdateUserBody} updateBody
 * @returns {Promise<OrderI.OrderDoc | null>}
 */
export const updateOrder = async (
  orderId: string,
  updateBody: Partial<OrderI.Order>,
): Promise<OrderI.OrderDoc | null> => {
  const order = await getOrder(orderId);
  if (!order) throw new ApiError(httpStatus.NOT_FOUND, 'Order not found');

  const { packageData } = updateBody;

  if (packageData && !order.packageData) {
    packageData.depth = updateBody.packageData?.length || 0;
    Object.assign(order, { packageSettings: packageData });
  } else if (packageData && order.packageData) {
    Object.assign(order, {
      packageData: {
        ...order.packageData,
        depth: packageData?.depth || packageData?.length,
        length: packageData?.depth || packageData?.length,
        width: packageData?.width,
        height: packageData?.height,
        bulks: packageData?.bulks,
      },
    });
  } else {
    Object.assign(order, updateBody);
  }

  await order.save();
  return order;
};

/**
 * Delete order by id
 * @param {string} orderId
 * @returns {Promise<OrderI.OrderDoc | null>}
 */
export const deleteOrder = async (orderId: string): Promise<OrderI.OrderDoc | null> => {
  const order = await getOrder(orderId);
  if (!order) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Order not found');
  }
  await order.remove();
  return order;
};

/**
 * Get all orders
 * @returns {Array<OrderI.OrderDoc | null>}
 */
export const filterOrders = async (
  // @ts-ignore
  { userId, limit, from, sort, dateFrom, dateTo, status = 'all', delivery = 'all', tag },
) => {
  const queryDate = { 'orderData.created_at': { $gte: dateFrom, $lte: dateTo } };
  const statusFil = statusFilter[status as keyof typeof statusFilter];
  const queryDelivery = delivery === 'all' ? {} : { defaultDispatchType: { $in: [delivery] } };
  const queryStatus = status === 'all' ? {} : { trackingStatus: { $in: [statusFil] } };
  const queryOrderNumber = tag && !isNaN(tag) && tag.length < 7 ? { 'orderData.number': parseInt(tag) } : {};
  const cuilOrDni = tag && !isNaN(tag) && tag.length > 6 ? { 'recipient.cuil': tag.toString() } : {};
  const rgx = (pattern: any) => new RegExp(`.*${pattern}.*`);
  const tagSearch = rgx(tag);
  const nameSurname =
    !tag || !isNaN(tag)
      ? {}
      : {
          $or: [
            { 'recipient.firstName': { $regex: tagSearch, $options: 'i' } },
            { 'recipient.lastName': { $regex: tagSearch, $options: 'i' } },
          ],
        };

  // const orders: any = await Order.aggregate([
  //   {
  //     $match: { userId },
  //   },
  //   {
  //     $match: queryOrderNumber,
  //   },
  //   {
  //     $match: cuilOrDni,
  //   },
  //   {
  //     $match: queryDate,
  //   },
  //   {
  //     $match: queryStatus,
  //   },
  //   {
  //     $match: queryDelivery,
  //   },
  //   {
  //     $match: nameSurname,
  //   },

  //   {
  //     // @ts-ignore
  //     $sort: { 'orderData.created_at': Number(sort) || -1 },
  //   },
  //   {
  //     $facet: {
  //       totalOrders: [
  //         {
  //           $count: 'totals',
  //         },
  //       ],
  //       data: [
  //         {
  //           $skip: Number(from) || 0,
  //         },
  //         {
  //           $limit: Number(limit) || 5,
  //         },
  //       ],
  //     },
  //   },
  // ]);
  // if (orders[0].data.length < 1) {
  //   return {
  //     orders: [],
  //     total: orders[0].totalOrders.length >= 1 ? orders[0].totalOrders[0].totals : 0,
  //   };
  // }
  // return {
  //   orders: orders[0].data,
  //   total: orders[0].totalOrders[0].totals,
  // };

  const totalOrdersPipeline = [
    { $match: { userId } },
    { $match: queryOrderNumber },
    { $match: cuilOrDni },
    { $match: queryDate },
    { $match: queryStatus },
    { $match: queryDelivery },
    { $match: nameSurname },
    { $count: 'totals' },
  ];

  const dataPipeline: PipelineStage[] = [
    { $match: { userId } },
    { $match: queryOrderNumber },
    { $match: cuilOrDni },
    { $match: queryDate },
    { $match: queryStatus },
    { $match: queryDelivery },
    { $match: nameSurname },
    // @ts-ignore
    { $sort: { 'orderData.created_at': Number(sort) || -1 } },
    { $skip: Number(from) || 0 },
    { $limit: Number(limit) || 5 },
  ];

  const totalOrdersResult = await Order.aggregate(totalOrdersPipeline);
  const dataResult = await Order.aggregate(dataPipeline);

  return {
    total: totalOrdersResult[0]?.totals || 0,
    orders: dataResult,
  };
};

/**
 * Format order
 * @param order
 * @param user
 * @param type
 * @returns
 */
export const formatOrders = (order: OrderDoc, user: UserIDoc, type: string = 'all') => {
  const orderData = order?.orderData;
  const addressUser = user.shippingAddress.address;
  
  if (!order.trackingStatus) return false;

  // @ts-ignore
  const { fullName, firstName, lastName, cuil } = order?.recipient;
  const statusOCA = statusMapOCA[order.trackingStatus].split('-')[0];

  // store -> shippingAddress : orderData.shipping_address
  const address: any =
    order.defaultDispatchType === 'store' || order.defaultDispatchType === 'locker' ? order.shippingAddress : order.orderData.shipping_address;
  const formattedOrders: any = {
    orderId: order?.orderId,
    orderNumber: orderData.number,
    creationDate: orderData.created_at,
    trackingStatus: statusOCA,
    defaultDispatchType: order.defaultDispatchType,
    label: order.label,
    items: formatItems(orderData.products),
    totalSpent: orderData.total,
    subTotal: orderData.subtotal,
    discount: orderData.discount || 0,
    shippingCost: orderData.shipping_cost_customer,
    origin: {
      province: addressUser.province,
      locality: addressUser.locality,
      number: addressUser.number,
      street: addressUser.street,
      floor: addressUser.floor,
      apartment: addressUser.apartment,
      postalCode: addressUser.postalCode,
    },
    recipient: {
      // @ts-ignore
      fullName: `${firstName} ${lastName}` || '',
      firstName,
      lastName,
      cuil,
    },

    shippingAddress: {
      province: address?.province || '',
      locality: address?.locality || address?.city,
      number: address?.number || '',
      street: address?.address || address?.street,
      floor: address?.floor || '',
      apartment: address?.floor || '',
      postalCode: address?.zipcode || address?.postalCode,
    },
    packageSettings: order.packageSettings || '',
    receiptSettings: order.receiptSettings,
    trackingUrl: order.trackingUrl,
  };

  if (order.packageData) {
    formattedOrders.packageData = {
      width: order.packageData?.width,
      height: order.packageData?.height,
      length: order.packageData?.length,
      bulks: order.packageData?.bulks || DEFAULT_BULKS,
    };
    delete formattedOrders.packageSettings;
  } else {
    formattedOrders.packageSettings.bulks = order.packageSettings?.bulks || DEFAULT_BULKS;
  }

  if (type === 'orderById') {
    delete formattedOrders.creationDate;
    delete formattedOrders.trackingStatus;
    delete formattedOrders.label;
  } else {
    delete formattedOrders.items;
  }
  return formattedOrders;
};

export const getDataReceipt = (
  order: OrderDoc,
  user: UserIDoc,
  receiptConfig: ReceiptConfig,
): DataReceipt => {
  const shippingAddress =
    order.shippingAddress.impositionCenterId != '0'
      ? order!.shippingAddress
      : order!.orderData.shipping_address;
  const products = order.orderData.products.map(({ name, price }) => {
    return {
      name,
      price,
    };
  });

  const dataReceipt: DataReceipt = {
    storeName: user.storeData['name'].es,
    orderNumber: order.orderData.number,
    purchaseDate: order.orderData.created_at.split('T')[0] || '',
    recipient: {
      nameSurname: `${order.recipient.firstName} ${order.recipient.lastName}`,
      dni: order.recipient.cuil || '',
      postalCode: 'zipcode' in shippingAddress ? shippingAddress?.zipcode : shippingAddress.postalCode,
      street: 'street' in shippingAddress ? shippingAddress?.street : shippingAddress.address,
      city: 'city' in shippingAddress ? shippingAddress?.city : shippingAddress.locality,
      province: shippingAddress?.province,
    },
    items: {
      products,
      subtotal: order.orderData.subtotal,
      shippingCost: order.orderData.shipping_cost_customer,
      total: order.orderData.total,
      paymentMethod: 'gateway_name' in order.orderData ? order.orderData.gateway_name : '',
    },
    remitter: {
      nameSurname: `${user.shippingAddress.firstName} ${user.shippingAddress.lastName}`,
      postalCode: user.shippingAddress.address.postalCode,
      province: user.shippingAddress.address.province,
      country: 'Argentina',
    },
    notes: order.orderData.note || '',
    receiptSettings: receiptConfig,
    shippingName: `${order.orderData.shipping_carrier_name} - ${order.orderData.shipping_option}`,
  };

  if (!receiptConfig.isOrderInfoIncluded) delete dataReceipt.items;
  if (!receiptConfig.isRemitterIncluded) delete dataReceipt.remitter;
  if (!receiptConfig.isNotesIncluded) delete dataReceipt.notes;
  if (!receiptConfig.isClientIdIncluded) delete dataReceipt.recipient.dni;
  return dataReceipt;
};

export const getOrderShipmentNumber = async (shipmentNumber: string): Promise<OrderI.OrderDoc | null> =>
  Order.findOne({ shipmentNumber });

export const getOrdersByUsers = async (usersId: string[]): Promise<OrderI.OrderDoc[] | []> => {
  return Order.find({ userId: { $in: usersId } });
};

export const getPendingOrdersByUser = async (usersId: string): Promise<OrderI.OrderDoc[] | []> => {
  return Order.find({ userId: { $in: usersId }, trackingStatus: CodeStatusOCAEnum.PENDING });
};

