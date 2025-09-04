export function getBuffers(files: string[]) {
	return files.map((file) => Buffer.from(file, 'base64'));
}

export function getHTMLImg(imgBase64: string) {
	return ` 
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Label</title>
        <style>
          body {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
          }
          img {
            max-width: 100%;
            max-height: 100%;
          }
        </style>
      </head>
      <body>
        <img src="data:image/png;base64,${imgBase64}" alt="Label" />
      </body>
      </html>
    `;
}
