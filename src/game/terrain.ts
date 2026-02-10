import * as THREE from 'three';

/**
 * Terrain settings interface
 */
export interface TerrainSettings {
  seed: number;
  amplitude: number;
  frequency: number;
  size: number;
  resolution: number;
}

/**
 * Default terrain settings
 */
export const DEFAULT_TERRAIN_SETTINGS: TerrainSettings = {
  seed: 12345,
  amplitude: 3,
  frequency: 0.1,
  size: 50,
  resolution: 64
};

/**
 * Simple seeded pseudo-random noise function using sine waves.
 * Generates deterministic terrain based on seed.
 */
function noise(x: number, z: number, seed: number): number {
  // Hash-based pseudo-random for seed variation
  const sin1 = Math.sin(x * 1.5 + z * 2.3 + seed * 0.1);
  const sin2 = Math.sin(x * 3.1 + z * 4.7 + seed * 0.2);
  const sin3 = Math.sin(x * 6.7 + z * 8.9 + seed * 0.3);
  const sin4 = Math.sin(x * 13.3 + z * 17.1 + seed * 0.4);

  // Combine sine waves with decreasing amplitude for octaves
  const value = (sin1 + sin2 * 0.5 + sin3 * 0.25 + sin4 * 0.125) / 1.875;
  
  // Normalize to 0-1 range
  return (value + 1) / 2;
}

/**
 * Procedural terrain class with seeded noise generation
 */
export class Terrain {
  private readonly seed: number;
  private readonly amplitude: number;
  private readonly frequency: number;
  private readonly size: number;
  private readonly resolution: number;
  private mesh: THREE.Mesh;

  constructor(settings: Partial<TerrainSettings> = {}) {
    const fullSettings = { ...DEFAULT_TERRAIN_SETTINGS, ...settings };
    this.seed = fullSettings.seed;
    this.amplitude = fullSettings.amplitude;
    this.frequency = fullSettings.frequency;
    this.size = fullSettings.size;
    this.resolution = fullSettings.resolution;
    this.mesh = this.createTerrainMesh();
  }

  public getSeed(): number {
    return this.seed;
  }

  /**
   * Get terrain height at any (x, z) position using seeded noise
   */
  public getHeightAt(x: number, z: number): number {
    const height = noise(x * this.frequency, z * this.frequency, this.seed);
    return height * this.amplitude;
  }

  /**
   * Get the terrain mesh for adding to scene
   */
  public getMesh(): THREE.Mesh {
    return this.mesh;
  }

  public getHalfSize(): number {
    return this.size / 2;
  }

  /**
   * Create the terrain mesh with procedural height modification
   */
  private createTerrainMesh(): THREE.Mesh {
    const material = new THREE.MeshStandardMaterial({
      color: 0x5a7d3a,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: true
    });

    const geometry = new THREE.PlaneGeometry(
      this.size,
      this.size,
      this.resolution,
      this.resolution
    );

    // Modify vertex heights using seeded noise
    const positions = geometry.attributes.position;
    const vertexCount = positions.count;

    for (let i = 0; i < vertexCount; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i); // Plane starts in XY plane, Y will become Z after rotation
      const height = this.getHeightAt(x, -y); // -y because plane Y maps to z coordinate
      positions.setZ(i, height);
    }

    // Update normals for proper lighting
    geometry.computeVertexNormals();

    // Rotate to lay flat (plane creates in XY, rotate -90deg around X)
    geometry.rotateX(-Math.PI / 2);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;

    return mesh;
  }
}
