import './style.css';
import { Renderer } from './engine/renderer';
import { Input } from './engine/input';
import { Loop } from './engine/loop';
import { World } from './game/world';
import { Player } from './game/player';
import { Camera } from './game/camera';

class Game {
  private renderer: Renderer;
  private input: Input;
  private loop: Loop;
  private world: World;
  private player: Player;
  private camera: Camera;

  constructor() {
    const container = document.getElementById('game-container') as HTMLElement;

    this.input = new Input();
    this.renderer = new Renderer(container);
    this.loop = new Loop();

    const scene = this.renderer.getScene();
    this.world = new World(scene);

    const terrain = this.world.getTerrain();
    const groundY = terrain.getHeightAt(0, 0);
    this.player = new Player(scene, this.input, groundY, terrain);

    this.camera = new Camera(this.renderer.getCamera(), this.input);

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
