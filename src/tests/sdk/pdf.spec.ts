/* eslint-disable no-console */
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { ocaControllers } from 'oca-package';

// eslint-disable-next-line @typescript-eslint/no-var-requires, import/extensions
const ocaService = require('oca-package/dist/services/rest.service.js');

const ticketsHTML = [
	"<!DOCTYPE html PUBLIC '-//W3C//DTD XHTML 1.0 Transitional//EN' 'http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd'><html xmlns='http://www.w3.org/1999/xhtml'><head><style>body { margin: 0px; padding: 0px; font: medium Calibri; } * { box-sizing: border-box; -moz-box-sizing: border-box; } .page {  width: 9cm; min-height: 14cm; padding: 0cm; margin: 0cm auto; border: 1px #D3D3D3 solid; border-radius: 5px; background: white; box-shadow: 0 0 5px rgba(0, 0, 0, 0.1); } .page td { padding: 0px; text-align: left; vertical-align: top;} .subpage { padding: 0cm; border: 5px red solid; height: 100mm; outline: 2cm #FFEAEA solid; } @page { size: 9cm 14cm; margin: 0; } @media print { .page { margin: 0; border: initial; border-radius: initial; width: initial; min-height: initial; box-shadow: initial; background: initial; page-break-after: always; -webkit-print-color-adjust: exact; size: landscape; } }.page .acuseTroquel table{ border: solid 1px #000; border-collapse: separate; } .detalleContenidoTabla{ border: solid 2px; whidth: 9.5 cm !important} .page .etiqueta{ width: 9.5cm !important; height: 13.5cm !important; border-spacing: 0px; border: 1px #000000 solid; font-size: 15px; } .page .etiqueta table{ border: solid 1px #000; border-collapse: collapse; } .page .etiqueta tr{ padding: 0px; border: 1px #000000 solid; text-align: center; vertical-align: middle; } .page .etiqueta td{ max-width: 205px; padding: 0px; border: 1px #000000 solid; text-align: center; vertical-align: middle; } .imagenProducto{ width: 103px; } .imagenServicio{ height: 20px; } .imagenQR{ width: 150px; height: 150px; margin: 5px; } .imagenBarCode{ padding: 2px; margin-bottom: -5px; } .numeroBarCode{ font-weight: bold; font-size: 14px; } .codigoQR{ font-weight: bold; font-size: large;} .sucursalDestinoCodigo{ font-size: 35px; font-weight: bold; } .sucursalDestino{ font-size: 15px; padding-left: 2px; padding-right: 2px; } .sucusalOrigen{ font-size: 30px; } .zonaCP{ font-size: 55px; font-weight: bold; position: relative; display: inline-block; line-height: 40px;} .tipoEntrega{ font-size: 12px;} .tipoAOBlanco{ font-size: 30px; font-weight: bold; position: absolute; margin-top: -0.62em; margin-left: -0.55em; } .tipoAONegro{ font-size: 30px; font-weight: bold; position: absolute; margin-top: -0.62em; margin-left: -0.55em; color: #FFFFFF; } .nroRemito{ font-size: 15px; padding-left: 2px; padding-right: 2px; } .tipoRemito{ font-size:15px; padding-left: 2px; padding-right: 2px; color: white; } .remito{ font-size:15px; padding-left: 2px; padding-right: 2px;} .numeroRemito{ font-size:13px; padding-left: 2px; padding-right: 2px;} .devuelveRemito{ font-size: 15px; padding-left: 2px; padding-right: 2px; border-top: 2px #000000 solid;order-bottom: 2px #000000 solid; background-color: rgb(190, 188, 188);} .remitoMultiple{ font-size: 15px; padding-left: 2px; padding-right: 2px; border-top: 2px #000000 solid; background-color: rgb(190, 188, 188);} .destinatarioContenedorTabla{ display: table; height: 46px; width: 100%;} .destinatarioContenedorCelda{ display: table-cell; vertical-align: middle; } .destinatarioContenido{ overflow: hidden; max-height: 46px; font-size: 13px; padding-left: 2px; padding-right: 2px; } .remitenteContenedorTabla{ display: table; height: 30px; width: 100%;} .remitenteContenedorCelda{ display: table-cell; vertical-align: middle; } .remitenteContenido{ overflow: hidden; max-height: 30px; font-size: 12px; padding-left: 2px; padding-right: 2px; } .datoPaquete{ font-size: 13px; } .observacionesContenedorTabla{ display: table; height: 90px; } .observacionesContenedorCelda{ display: table-cell; vertical-align: middle;} .observacionesContenido{ overflow: hidden; max-height: 92px; font-size: 13px; padding-left: 2px; padding-right: 2px; } .acuseDatosContenedorTabla{ display: table; } .acuseDatosContenedorCelda{ display: table-cell; vertical-align: middle; } .acuseDatosContenido{ font-size: 13px; max-height: 150px; min-height: 191px; padding-top: 10px; padding-left: 5px; } </style></head><body marginwidth='0' marginheight='0' topmargin='0' leftmargin='0'><div id='etiquetas'><div style='page-break-before: always;'></div><table class='page'><tr><td><table class='etiqueta'><tr style='height: 40px;'><td bgcolor='#50307e'><img class='imagenProducto' src='http://www5.oca.com.ar/OCAEpakNet/Imagenes/logoEtiqueta_ePak.png'/></td><td bgcolor='#BEBCBC'><a>OR</a></td><td colspan='2'><a class='sucusalOrigen'>105690324</a></td></tr><tr><td bgcolor='#BEBCBC'><a>GUÍA</a></td><td colspan='3'><img class='imagenBarCode' id='imagenBarCode' src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALIAAAAYCAYAAABeDafgAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAVfSURBVHhefYoBiixZDMPm/pf+u4YWCNeLBSGxlb//+ZcJ7EC/Omd31/YYd+1XXi44LxeclwvOy4VXBt+hf4O7vtme7pyhfeB+/fluD5cnX647tvtA5x/2b74y0K/O2d21PcZd+5WXC87LBeflgvNy4ZXBd+jf4K5vtqc7Z2gfuF9/vtvD5cmX647tPtD5h/2brwz0q3N2d22Pcdd+5eWC83LBebngvFx4ZfAd+je465vt6c4Z2gfu15/v9nB58uW6Y7sPdP5h/+YrA/3qnN1d22PctV95ueC8XHBeLjgvF14ZfIf+De76Znu6c4b2gfv157s9XJ58ue7Y7gOdf9i/+cpAvzpnd9f2GHftV14uOC8XnJcLzsuFVwbfoX+Du77Znu6coX3gfv35bg+XJ1+uO7b7QOcf9m++MtCvztndtT3GXfuVlwvOywXn5YLzcuGVwXfo3+Cub7anO2doH7hff77bw+XJl+uO7T7Q+Yf9m68M9Ktzdndtj3HXfuXlgvNywXm54LxceGXwHfo3uOub7enOGdoH7tef7/ZwefLlumO7D3T+Yf/mKwP96pzdXdtj3LVfebngvFxwXi44LxdeGXyH/g3u+mZ7unOG9oH79ee7PVyefLnu2O4DnX/Yv/nKQL86Z3fX9hh37VdeLjgvF5yXC87LhVcG36F/g7u+2Z7unKF94H79+W4Plydfrju2+0DnH/ZvvjLQr87Z3bU9xl37lZcLzssF5+WC83LhlcF36N/grm+2pztnaB+4X3++28PlyZfrju0+0PmH/ZuvDPSrc3Z3bY9x137l5YLzcsF5ueC8XHhl8B36N7jrm+3pzhnaB+7Xn+/2cHny5bpjuw90/mH/5isD/eqc3V3bY9y1X3m54LxccF4uOC8XXhl8h/4N7vpme7pzhvaB+/Xnuz1cnny57tjuA51/2L/5ykC/Omd31/YYd+1XXi44LxeclwvOy4VXBt+hf4O7vtme7pyhfeB+/fluD5cnX647tvtA5x/2b74y0K/O2d21PcZd+5WXC87LBeflgvNy4ZXBd+jf4K5vtqc7Z2gfuF9/vtvD5cmX647tPtD5h/2brwz0q3N2d22Pcdd+5eWC83LBebngvFx4ZfAd+je465vt6c4Z2gfu15/v9nB58uW6Y7sPdP5h/+YrA/3qnN1d22PctV95ueC8XHBeLjgvF14ZfIf+De76Znu6c4b2gfv157s9XJ58ue7Y7gOdf9i/+cpAvzpnd9f2GHftV14uOC8XnJcLzsuFVwbfoX+Du77Znu6coX3gfv35bg+XJ1+uO7b7QOcf9m++MtCvztndtT3GXfuVlwvOywXn5YLzcuGVwXfo3+Cub7anO2doH7hff77bw+XJl+uO7T7Q+Yf9m68M9Ktzdndtj3HXfuXlgvNywXm54LxceGXwHfo3uOub7enOGdoH7tef7/ZwefLlumO7D3T+Yf/mKwP96pzdXdtj3LVfebngvFxwXi44LxdeGXyH/g3u+mZ7unOG9oH79ee7PVyefLnu2O4DnX/Yv/nKQL86Z3fX9hh37VdeLjgvF5yXC87LhVcG36F/g7u+2Z7unKF94H79+W4Plydfrju2+0DnH/ZvvjLQr87Z3bU9xl37lZcLzssF5+WC83LhlcF36N/grm+2pztnaB+4X3++28PlyZfrju0+0PmH/ZuvDPSrc3Z3bY9x137l5YLzcsF5ueC8XHhl8B36N7jrm+3pzhnaB+7Xn+/2cHny5bpjuw90/mH/5isD/eqc3V3bY9y1X3m54LxccF4uOC8XXhl8h/4N7vpme7pzhvaB+/Xnuz1cnny57tjuA51/2H9/f//+AzoJe5u1MIIPAAAAAElFTkSuQmCC'/><br/><a class='numeroBarCode'>6092000000000009322-1</a></td></tr><tr><td bgcolor='#BEBCBC'><a>DOC. CLIENTE</a></td><td bgcolor='#BEBCBC' style='width: 90px;'><a>BULTO</a></td><td bgcolor='#BEBCBC'><a>OPERATIVA</a></td><td bgcolor='#BEBCBC'><a>PESO</a></td></tr><tr><td><a class='datoPaquete'>106</a></td><td><a class='datoPaquete'>1/1</a></td><td><a class='datoPaquete'>303619</a></td><td><a class='datoPaquete'>1,88</a></td></tr><tr><td bgcolor='#BEBCBC'><a>SUCURSAL DESTINO</a></td><td colspan='2'><a class='sucursalDestinoCodigo'>RCU - A01</a></td><td style='width: 46px;'><a class='zonaCP'> </a></td></tr><tr><td style='height:25px;' colspan='4' bgcolor='#FFFFFF'><img class='imagenServicio' src='http://www5.oca.com.ar/OCAEpakNet/Imagenes/estandar.png'/></td></tr><tr height='40px'><td bgcolor='#BEBCBC'><a class='tipoEntrega'>TIPO DE ENTREGA</a></td><td colspan='3'><a class='sucursalDestino'>DOMICILIO DEL DESTINATARIO</a></td></tr><tr><td colspan='4' bgcolor='#DBDED9'><a>DESTINATARIO</a></td></tr><tr><td colspan='4'><div class='destinatarioContenedorTabla'><div class='destinatarioContenedorCelda'><div class='destinatarioContenido'>Paula Canonero - Ruta A005 KM 1 - EMPRESA: AGROTECNOLOGÍA Y SERVICIO - AL LADO DE CAMIONES RAPPEN KM 1 EM EMPR (5800) Rio Cuarto - CORDOBA - Tel: 543585622598</div></div></div></td></tr><tr><td colspan='2' bgcolor='#BEBCBC'><a>OBSERVACIONES</a></td><td rowspan='3' colspan='4'><img class='imagenQR' id='imagenQR' src='data:image/png;base64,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'/></td></tr><tr><td colspan='2' style='height: 93px;'><div class='observacionesContenedorTabla'><div class='observacionesContenedorCelda'><div class='observacionesContenido'>Sin observaciones</div></div></div></td></tr><tr><td bgcolor='#BEBCBC'><a>SUCURSAL ORIGEN</a></td><td><a class='sucusalOrigen'>VSF</a></td></tr><tr><td colspan='4' bgcolor='#DBDED9'><a>REMITENTE</a></td></tr><tr><td colspan='4'><div class='remitenteContenedorTabla'><div class='remitenteContenedorCelda'><div class='remitenteContenido'>vg Sophie - Obs: Sophie V</div></div></div></td></tr></table></td><tr><td style='height:100%'></td></tr></table></div></body></html>"
];

const orderTracking = [
	{
		deliveryId: '12345',
		deliveryNumber: 'ABC123'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '12345',
		deliveryNumber: 'ABC123'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '12345',
		deliveryNumber: 'ABC123'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '12345',
		deliveryNumber: 'ABC123'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	},
	{
		deliveryId: '67890',
		deliveryNumber: 'DEF456'
	}
];

describe('getDeliveryTicketsHTML', () => {
	// Should return a string of HTML when given valid input
	it('should return a string of HTML when given valid input', async () => {
		jest.spyOn(ocaService, 'get').mockResolvedValue(JSON.stringify({ elements: [{ elements: [{ text: ticketsHTML }] }] }));

		// Act
		const result = await ocaControllers.deliveryController.getDeliveryTickets(orderTracking, 'PDF');
		expect(result).toBeDefined();

		const tempFilePath = path.join(__dirname, 'receipt-test.pdf');
		try {
			// eslint-disable-next-line security/detect-non-literal-fs-filename
			fs.unlinkSync(tempFilePath);
		} catch (error) {
			//
		}
		fs.writeFileSync(tempFilePath, Buffer.from(result, 'base64'));

		expect(fs.existsSync(tempFilePath)).toBe(true);

		const openCommand = `start "" "${tempFilePath}"`;

		exec(openCommand, (error, _stdout, stderr) => {
			if (error) {
				console.error(`Error al abrir el archivo PDF: ${error.message}`);
				return;
			}
			if (stderr) {
				console.error(`Error al abrir el archivo PDF: ${stderr}`);
				return;
			}
			try {
				// eslint-disable-next-line security/detect-non-literal-fs-filename
				fs.unlinkSync(tempFilePath);
			} catch (errorTwo) {
				//
			}
		});
	});
});
