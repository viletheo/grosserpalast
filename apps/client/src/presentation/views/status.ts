import type { Status } from "../types/status.js";

export const statusView = ({ connected }: Status): string =>
  connected ? "Live" : "Disconnected from the server. Retrying…";
