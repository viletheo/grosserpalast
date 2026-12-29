import { dealHand, pressButton } from "../actions/remote.js";

export class RemoteController {
  static press = pressButton;
  static deal = dealHand;
}
