import * as THREE from 'three';
import { Terrain } from '../terrain';

export type WorkbenchType = 'lumber' | 'mining';

export interface WorkbenchDefinition {
  type: WorkbenchType;
  name: string;
  woodCost: number;
  stoneCost: number;
  color: number;
}

export const WORKBENCH_TYPES: Record<WorkbenchType, WorkbenchDefinition> = {
  lumber: {
    type: 'lumber',
    name: 'Lumber Workbench',
    woodCost: 5,
    stoneCost: 2,
    color: 0x8B4513
  },
  mining: {
    type: 'mining',
    name: 'Mining Workbench',
    woodCost: 2,
    stoneCost: 5,
    color: 0x696969
  }
};

export class Workbench {
  private mesh: THREE.Group;
  private type: WorkbenchType;
  private position: { x: number, z: number };

  constructor(type: WorkbenchType, x: number, z: number, terrain: Terrain) {
    this.type = type;
    this.position = { x, z };
    this.mesh = this.createWorkbenchMesh(type, x, z, terrain);
  }

  private createWorkbenchMesh(type: WorkbenchType, x: number, z: number, terrain: Terrain): THREE.Group {
    const group = new THREE.Group();
    const height = terrain.getHeightAt(x, z);
    const def = WORKBENCH_TYPES[type];
    
    // Top
    const topGeom = new THREE.BoxGeometry(1.5, 0.2, 1);
    const topMat = new THREE.MeshStandardMaterial({ color: def.color });
    const top = new THREE.Mesh(topGeom, topMat);
    top.position.y = 0.8;
    top.castShadow = true;
    group.add(top);

    // Legs
    const legGeom = new THREE.BoxGeometry(0.15, 0.8, 0.15);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
    const legPositions = [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]];
    for (const [lx, lz] of legPositions) {
      const leg = new THREE.Mesh(legGeom, legMat);
      leg.position.set(lx, 0.4, lz);
      leg.castShadow = true;
      group.add(leg);
    }

    group.position.set(x, height, z);
    return group;
  }

  getMesh(): THREE.Group { return this.mesh; }
  getType(): WorkbenchType { return this.type; }
  getPosition(): { x: number, z: number } { return this.position; }
}
