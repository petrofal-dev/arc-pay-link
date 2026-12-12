# Arc Pay Link

Create a USDC payment request for [Arc Testnet](https://testnet.arcscan.app) and share it as a link or QR code. The person who opens it connects a browser wallet, lands on the right network and sends the exact amount to the right address, without copying anything by hand.

It is a static front-end. There is no backend, no account and no database: the whole request lives in the link itself.

## How it works

1. **Create.** Enter a receiving address, an amount and an optional payee name and note. The page builds a link such as `https://your-site/#/pay?to=0x…&amount=25&memo=Invoice%2042` and a QR code for it.
2. **Share.** Copy the link or show the QR code.
3. **Pay.** The payer opens it, connects a wallet (MetaMask, Rabby or anything that injects `window.ethereum`), and the page switches or adds Arc Testnet, checks their USDC balance and sends a standard ERC-20 `transfer` for the requested amount. The transaction hash links to the block explorer.

If the payer has no browser wallet, the page also shows manual instructions: the address, the amount and the network details to add by hand.

## Network

| | |
|---|---|
| Chain | Arc Testnet |
| Chain ID | `5042002` |
| Gas asset | USDC (native) |
| RPC | `https://rpc.testnet.arc.network` |
| Explorer | `https://testnet.arcscan.app` |
| USDC (ERC-20 interface) | `0x3600000000000000000000000000000000000000`, 6 decimals |

## Design notes

- Routing is done with the URL hash (`#/` and `#/pay?...`), so the app deploys as plain static files on any host with no rewrite rules.
- All on-chain reads and writes go through the payer's own wallet provider, so the page does not depend on calling a public RPC straight from the browser.
- Amounts are validated for at most 6 decimals, the precision the token can represent.
- The note and payee name are only shown on the pay page. They are not written on-chain.
- Recent requests are kept in `localStorage` for convenience and can be cleared from the page.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Stack

React 18, TypeScript, Vite, ethers v6, qrcode.

## License

MIT
