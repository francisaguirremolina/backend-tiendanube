import { generatePDFString } from '../services/pdf.service';
import { DataReceipt } from '../interfaces/oca.interfaces';
import { ReceiptConfig } from '../interfaces/user.interfaces';

const formatHTML = (dataReceipt: DataReceipt, receiptConfig: ReceiptConfig) => {
	const date = dataReceipt.purchaseDate?.split('-')!;
	const dateFormat = `${date[2]}/${date[1]}/${date[0]}`;
	const { isOrderInfoIncluded, isRemitterIncluded, isNotesIncluded, isClientIdIncluded } = receiptConfig;
	const orderInfo = isOrderInfoIncluded ? '' : 'hidden';
	const remitterIncluded = isRemitterIncluded ? '' : 'hidden';
	const notesIncluded = isNotesIncluded ? '' : 'hidden';
	const idIncluded = isClientIdIncluded ? '' : 'hidden';

	let items = '';
	let prices = '';
	dataReceipt.items?.products.forEach((item) => {
		items += `<span class="example"> ${item.name}</span>`;
		prices += `<span class="example"> $${item.price}</span>`;
	});

	return `<!DOCTYPE html>
    <html lang="en">
    <head>
        <style>
            .form_receipt_preview {
                background-color: rgb(182, 182, 182);
                border-radius: 6px;
                padding: 1rem;
                max-height: 400px;
                overflow-y: auto;
            }
            .receipt_list {
                margin: 0 auto;
                padding: 0.5rem 1rem;
                list-style: none;
                background-color: white;
                border-radius: 6px;
                font-size: 14px;
            }
            .bold {
                font-weight: bold
            }
            .hr {
                margin: 0.5rem 0;
                padding: 0;
            }
            .align_right {
                text-align: right;
            }

            .example {
                color: gray;
                font-style: italic;
                font-size: 10px;
            }
            .receipt_item {
                display: flex;
                flex-direction: column;
                align-content: flex-start;
                justify-content: center;
            }
            .two_columns {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
        </style>
    </head>
    <body >

        <div class="receipt_list">
            <div class="receipt_item">
                <div class="two_columns">
                    <div class="receipt_item">
                        <span class="bold">Orden: #${dataReceipt.orderNumber}</span>
                        <span>Realizada el ${dateFormat}</span>
                    </div>
                    <span class="align_right bold">${dataReceipt.storeName}</span>
                    </div>
            </div>
            <hr>
            <div ${orderInfo}>
                <div class="receipt_item">
                    <div class="two_columns">
                        <div class="receipt_item">
                            <span>Productos</span>
                            ${items}
                        </div>
                        <div class="receipt_item align_right">
                            <span>Total</span>
                            ${prices}
                        </div>
                    </div>
                    <hr>
                    <div class="two_columns">
                        <div class="receipt_item">
                            <span>Subtotal:</span>
                            <span>Costo de envío:</span>
                            <span class="bold">Total:</span>
                        </div>
                    <div class="receipt_item align_right">
                        <span>$${dataReceipt?.items?.subtotal}</span>
                        <span>$${dataReceipt?.items?.shippingCost}</span>
                        <span class="bold">$${dataReceipt?.items?.total}</span>
                    </div>
                </div>
                <hr>
                <span>
                    Medio de pago: <span class="example"> ${dataReceipt?.items?.paymentMethod}</span>
                </span>
                <span>
                    Medio de envío: <span class="example">${dataReceipt?.shippingName}</span>
                </span>

                </div>
                </div>
                <hr>
                <div>
				<div class="receipt_item">
                    <span>Destinatario:</span>
                    <span class="example bold"> Nombre y apellido: ${dataReceipt?.recipient?.nameSurname} </span>
                    <span class="example bold">Dirección: ${dataReceipt?.recipient?.street} - ${dataReceipt?.recipient?.city} (${dataReceipt?.recipient?.province})</span>
                    <span class="example">Código postal: ${dataReceipt?.recipient?.postalCode}</span>
                    <span class="example" ${idIncluded}>DNI/CUIL: ${dataReceipt?.recipient?.dni}</span>

                </div>
			</div>
            <hr>
            <div ${remitterIncluded}>
                <div class="receipt_item">
                    <span>Remitente:</span>
                    <span class="example bold"> Nombre y apellido: ${dataReceipt?.remitter?.nameSurname} </span>
                    <span class="example">Código postal: ${dataReceipt?.remitter?.postalCode}</span>
                    <span class="example">Provincia: ${dataReceipt?.remitter?.province}</span>
                    <span class="example">País: ${dataReceipt?.remitter?.country}</span>
                </div>
            </div>
            <hr />
            <div ${notesIncluded}>
                <div class="receipt_item">
                    <span> Notas: </span>
                    <span class="example">${dataReceipt?.notes}</span>
                    <hr />
                </div>
            </div>
        </div>

    </body>

    </html>`;
};

const generateReceipt = async (dataReceipt: DataReceipt, receiptConfig: ReceiptConfig): Promise<string | null> => {
	const file = formatHTML(dataReceipt, receiptConfig);
	return generatePDFString(file);
};

export { generateReceipt };
