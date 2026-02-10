import './style.css';
import { Renderer } from './engine/renderer';
import { Input } from './engine/input';
import { Loop } from './engine/loop';
import { World } from './game/world';
import { Player } from './game/player';
import { Camera } from './game/camera';
import { inventory } from './game/inventory';
import { audio } from './audio/audio';
import { HUD } from './ui/hud';
import { PopupManager } from './ui/popup';

class Game {
  private renderer: Renderer;
  private input: Input;
  private loop: Loop;
  private world: World;
  private player: Player;
  private camera: Camera;
  private popupManager: PopupManager;

  constructor() {
    const container = document.getElementById('game-container') as HTMLElement;

    this.input = new Input();
    this.renderer = new Renderer(container);
    this.loop = new Loop();

    const scene = this.renderer.getScene();
    this.world = new World(scene);

    const terrain = this.world.getTerrain();
    const groundY = terrain.getHeightAt(0, 0);

    // Initialize audio for side effects (used by player)
    void audio;

    this.popupManager = new PopupManager();
    new HUD(inventory);

    const threeCamera = this.renderer.getCamera();
    this.camera = new Camera(threeCamera, this.input);
    this.player = new Player(
      scene,
      this.input,
      groundY,
      terrain,
      50,
      this.world.getTrees(),
      this.world.getStones(),
      this.popupManager,
      threeCamera,
      this.renderer.getCanvas()
    );

    this.loop.start((delta) => this.update(delta));
  }

  private update(delta: number): void {
    this.player.update(delta);

    const playerPosition = this.player.getPosition();
    this.camera.update(delta, playerPosition);

    this.renderer.render();
  }
}

new Game();
