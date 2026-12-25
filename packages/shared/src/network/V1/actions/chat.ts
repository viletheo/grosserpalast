import { Action } from "@pendular/common";
import { ChatMessage, ChatText } from "../schemas/chat.js";
import { Empty } from "../schemas/empty.js";

export const sendMessage = Action({ input: ChatText, outputs: [Empty] });

export const showMessage = Action({ input: ChatMessage, outputs: [Empty] });
