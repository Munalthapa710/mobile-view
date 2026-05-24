declare module 'qrcode-terminal' {
  interface GenerateOptions {
    small?: boolean;
  }
  interface QRCodeTerminal {
    generate(input: string, opts?: GenerateOptions, cb?: (output: string) => void): void;
    setErrorLevel(error: string): void;
    error: number;
  }
  const qrcodeTerminal: QRCodeTerminal;
  export = qrcodeTerminal;
}
