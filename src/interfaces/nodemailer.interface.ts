export interface MailOptions {
	subject: string;
	attachments: [];
	template: string;
}

export interface MailOptionsNodemailer {
	from: string;
	to: string;
	subject: string;
	attachments: [];
	html: string;
}
