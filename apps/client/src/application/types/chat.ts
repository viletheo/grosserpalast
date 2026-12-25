import type { ChatMessage } from "../../domain/types/chat.js";

export type SendMessage = (text: string) => Promise<void>;

export type ShowMessage = (message: ChatMessage) => void;
