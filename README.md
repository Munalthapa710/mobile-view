# Web Phone Preview

A CLI tool that generates a QR code for your local dev server URL, making it easy to preview React, Vite, and Next.js apps on your phone.

## Installation

```bash
npm install -g web-phone-preview
```

Or run directly without installation:

```bash
npx web-phone-preview
```

## Usage

```bash
# Auto-detect framework and port
npx web-phone-preview

# Specify a port
npx web-phone-preview --port 5173

# Specify a full URL
npx web-phone-preview --url http://localhost:3000

# Specify the framework explicitly
npx web-phone-preview --framework vite
npx web-phone-preview --framework next
npx web-phone-preview --framework cra

# Copy the phone URL to clipboard
npx web-phone-preview --copy

# JSON output (for scripting)
npx web-phone-preview --json

# Suppress QR code, only print URL
npx web-phone-preview --no-qr

# Verbose debug output
npx web-phone-preview --verbose

# Help
npx web-phone-preview --help
```

## How it works

1. Detects your framework (Vite, Next.js, Create React App) by reading `package.json`.
2. Resolves the port from auto-detection, common port scanning, or your `--port`/`--url` option.
3. Checks if your dev server is running on the specified port.
4. Finds your local LAN IP address.
5. Generates a QR code pointing to `http://<LAN_IP>:<port>`.
6. Displays tips for mobile testing.

## Prerequisites

- Your laptop and phone must be on the same Wi-Fi network.
- Your dev server must be bound to `0.0.0.0` (not `localhost`) for phone access.
  - **Vite:** `npm run dev -- --host 0.0.0.0`
  - **Next.js:** `next dev -H 0.0.0.0`
  - **CRA:** `HOST=0.0.0.0 npm start`

## Requirements

- Node.js 18+

## Publishing to npm

```bash
# Login
npm login

# Build
npm run build

# Publish
npm publish
```

## Local testing

```bash
# Build the project
npm run build

# Link globally
npm link

# Run from anywhere
web-phone-preview
```

## Limitations

- Both devices must be on the same network.
- Corporate networks with client isolation may block peer-to-peer traffic.
- HTTPS is not supported in preview mode (most local servers use HTTP).
- The tool checks if a port is open but does not verify the HTTP response.
- IPv6 is not explicitly supported.

## License

MIT
