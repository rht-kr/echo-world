import "./styles/main.css";
import "./styles/mobile.css";
import { Game } from "./game/Game.js";

const game = new Game({
    canvasRoot: document.getElementById("game-canvas"),
    uiRoot: document.getElementById("ui-root")
});
game.boot();