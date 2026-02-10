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
  private hud: HUD;

  constructor() {
    const container = document.getElementById('game-container') as HTMLElement;

    this.input = new Input();
    this.renderer = new Renderer(container);
    this.loop = new Loop();

    const scene = this.renderer.getScene();
    this.world = new World(scene);

    // Set initial resources for testing craft + place
    inventory.addWood(10);
    inventory.addStone(10);

    const terrain = this.world.getTerrain();
    const groundY = terrain.getHeightAt(0, 0);

    // Initialize audio for side effects (used by player)
    void audio;

    this.popupManager = new PopupManager();
    this.hud = new HUD(inventory, this.world.getTribesman(), this.world.getMiner(), this.world.getStockpile());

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
      this.renderer.getCanvas(),
      this.world
    );

    this.loop.start((delta) => this.update(delta));
  }

  private update(delta: number): void {
    this.player.update(delta);

    // Update tribesman NPC
    const tribesman = this.world.getTribesman();
    if (tribesman) {
      tribesman.update(delta);
    }
    
    // Update miner NPC
    const miner = this.world.getMiner();
    if (miner) {
      miner.update(delta);
    }

    // Update HUD (tribesman and miner status polling)
    this.hud.update();

    const playerPosition = this.player.getPosition();
    this.camera.update(delta, playerPosition);

    this.renderer.render();

    // End of frame - snapshot input for edge detection
    this.input.endFrame();
  }
}

new Game();
