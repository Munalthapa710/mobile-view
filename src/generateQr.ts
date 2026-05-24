import qrcodeTerminal from 'qrcode-terminal';

export function generateQr(url: string): void {
  qrcodeTerminal.generate(url, { small: false });
}
