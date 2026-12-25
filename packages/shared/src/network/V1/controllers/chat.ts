import { sendMessage, showMessage } from "../actions/chat.js";

export class ChatController {
  static send = sendMessage;
  static show = showMessage;
}
