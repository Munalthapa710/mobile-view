import qrcodeTerminal from 'qrcode-terminal';

export function generateQr(url: string): void {
  try {
    qrcodeTerminal.generate(url, { small: false });
  } catch {
    throw new Error('Could not generate a QR code. Shorten the URL or use --no-qr.');
  }
}
