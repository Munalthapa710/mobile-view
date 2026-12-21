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
npx web-phone-preview --url "http://localhost:3000/products?page=2#details"

# Select a specific LAN interface when using a VPN or multiple adapters
npx web-phone-preview --ip 192.168.1.25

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
2. Selects a LAN address, preferring physical interfaces and IPv4. `--ip` must match an address on this computer. Non-link-local IPv6 addresses are supported.
3. Tries the framework's default port first, then common ports (5173, 3000, 8080, 5000, 8000). Use either `--port` or `--url` to check only one port.
4. Sends `HEAD /` to the loopback addresses and the selected LAN address. Any HTTP response counts, including 404 or 405. The check never follows redirects.
5. Generates a phone URL and QR code. `--url` preserves HTTP or HTTPS, the path, query and fragment. Use localhost, a loopback or wildcard address, or the selected LAN address. URLs with credentials are rejected.

`--no-qr` writes only the phone URL to stdout. `--json` returns the URLs, framework, port, LAN IP and two flags: `reachable` means the LAN address responded from this computer; `localhostBound` means only loopback responded. Warnings and verbose logs go to stderr. `--copy` also works with either output mode. Linux clipboard support requires `xclip` (X11) or `wl-copy` (Wayland).

## Prerequisites

If only localhost responds, the CLI skips the QR code and clipboard and exits with a restart suggestion. Use `--json` to inspect the failed LAN check. For Vite, stop the existing server with Ctrl+C and restart it using the command below before scanning again.

- Connect both devices to the same trusted network. Binding to all interfaces exposes your server to other devices on that network.
- Your dev server must listen on the selected LAN interface. For IPv4, examples include:
  - **Vite (Windows PowerShell):** `npm.cmd run dev -- --host 0.0.0.0` (use `npm.cmd` to preserve the `--` separator)
  - **Vite (macOS/Linux):** `npm run dev -- --host 0.0.0.0`
  - **Next.js:** `next dev -H 0.0.0.0`
  - **CRA:** `HOST=0.0.0.0 npm start`

## Requirements

- Node.js 18+

## Local testing

```bash
npm ci
npm test
node bin/web-phone-preview.js --help
```

## Publishing to npm

```bash
npm publish --dry-run
npm login
npm publish
```

## Limitations

- Both devices must be on the same network.
- Corporate networks with client isolation may block peer-to-peer traffic.
- Automatic discovery uses HTTP and can find a different local web service. Specify `--url` for HTTPS or `--port` to avoid ambiguity.
- HTTPS probes allow self-signed development certificates. Your phone still needs to trust the certificate and it must cover the LAN address.
- A local check cannot confirm phone access through a firewall or verify that a specific page works. Check the displayed URL before sharing it, especially if it contains sensitive query parameters.

## License

MIT
