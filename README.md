# GrosserPalast

A first-person walk through an impossible building, shared with whoever else is in it. Offices turn into maintenance tunnels, greenhouses, forests, caves and rooftops, and everything in them is built by code.

Play it at [grosser.viletheo.com](https://grosser.viletheo.com).

## What is here

This repository has the client and everything it shares with the server. The server is not public.

| Folder | Contents |
| --- | --- |
| `apps/client` | The game in the browser: movement, drawing, ghosts and chat |
| `apps/web` | A minimal program that uses the shared package |
| `packages/shared` | The network contract, the description of the world and how it is drawn |
| `docs` | [How the project is organized](docs/architecture.md) |

## Working on it

It needs Node 20 or later and pnpm.

```
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

`pnpm dev` starts the client at `http://localhost:5173`. It looks for a server at `ws://localhost:3000/scene`, or at the address in `VITE_SERVER_URL`. Without one it stays waiting, because the map comes from the server. The public server only accepts the official page.

## License

The source is available, but it is not open source. It is under the [PolyForm Noncommercial License 1.0.0](LICENSE.md): you can read it, change it and share it for any purpose that is not commercial.
