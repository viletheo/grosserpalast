import { hidePlayer, movePlayer, placePlayer, showPlayer } from "../actions/players.js";

export class PlayersController {
  static move = movePlayer;
  static place = placePlayer;
  static show = showPlayer;
  static hide = hidePlayer;
}
