import * as THREE from 'three';
import { damp } from '../../lib/reference-core/core.mjs';
import { GATE, NPC, SEED, STEPPING_LANES, STREAM, TREES } from '../game/level';
import type { GameState } from '../game/state';

const PALETTE = {
  gateGold: 0xc9a227,
  waterTeal: 0x2f8f85,
  canopyGreen: 0x6b8f3d,
  canopyHighlight: 0x9fc25a,
  mossStone: 0x7d8a6e,
  flowerRed: 0xc23b2e,
  flowerPink: 0xd9688f,
  flowerPurple: 0x8673b8,
  bark: 0x4a3726,
  player: 0xe8dec0,
  npc: 0xbfe3b0,
  seed: 0xd7c36b,
};

function makeTree(x: number, z: number, scale: number): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.3 * scale, 3.2 * scale, 7),
    new THREE.MeshStandardMaterial({ color: PALETTE.bark, roughness: 0.95 }),
  );
  trunk.position.y = 1.6 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const canopyMat = new THREE.MeshStandardMaterial({ color: PALETTE.canopyGreen, roughness: 0.85 });
  const highlightMat = new THREE.MeshStandardMaterial({ color: PALETTE.canopyHighlight, roughness: 0.8 });
  for (let i = 0; i < 3; i++) {
    const r = (1.1 - i * 0.18) * scale;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), i === 0 ? highlightMat : canopyMat);
    sphere.position.set((i - 1) * 0.5 * scale, (3.2 + i * 0.7) * scale, (i - 1) * 0.3 * scale);
    sphere.castShadow = true;
    group.add(sphere);
  }
  group.position.set(x, 0, z);
  return group;
}

function makeFlowerCluster(x: number, z: number, color: number, count: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.08 });
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 0.25 + (i % 3) * 0.18;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), mat);
    bloom.position.set(Math.cos(angle) * radius, 0.22 + (i % 2) * 0.08, Math.sin(angle) * radius);
    group.add(bloom);
  }
  group.position.set(x, 0, z);
  return group;
}

function makeGate(): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(GATE.x - 0.95, 0, GATE.z);

  const panel = new THREE.Group();
  panel.position.x = 0.95;
  const goldMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gateGold,
    metalness: 0.85,
    roughness: 0.3,
    emissive: PALETTE.gateGold,
    emissiveIntensity: 0.05,
  });

  const barCount = 5;
  for (let i = 0; i < barCount; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), goldMat);
    bar.position.set(-0.9 + (i / (barCount - 1)) * 1.8, 1.4, 0);
    bar.castShadow = true;
    panel.add(bar);
  }
  for (let i = 0; i < 3; i++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.07), goldMat);
    rail.position.set(0, 0.3 + i * 1.1, 0);
    panel.add(rail);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 24, Math.PI), goldMat);
  arch.position.set(0, 2.8, 0);
  panel.add(arch);
  const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 20), goldMat);
  swirl.position.set(0, 3.3, 0);
  panel.add(swirl);

  pivot.add(panel);
  return pivot;
}

export class GateWorld {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private readonly player: THREE.Group;
  private readonly npc: THREE.Mesh;
  private readonly seed: THREE.Mesh;
  private readonly gatePivot: THREE.Group;
  private readonly streamMesh: THREE.Mesh;
  private readonly streamGeom: THREE.PlaneGeometry;
  private readonly streamBase: Float32Array;
  private clock = 0;
  private cameraX = 0;
  private cameraZ = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Cap DPR so high-density phone screens don't multiply fragment cost beyond what the scene needs.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 60);

    this.scene.fog = new THREE.Fog(0x14201a, 10, 28);
    this.scene.background = new THREE.Color(0x0e1811);

    const hemi = new THREE.HemisphereLight(0x8fae7a, 0x2a2015, 0.9);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b0, 1.4);
    sun.position.set(6, 10, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 30;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight(0x3a4a33, 0.35));

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 22, 1, 1),
      new THREE.MeshStandardMaterial({ color: PALETTE.mossStone, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.streamGeom = new THREE.PlaneGeometry(20, STREAM.zMax - STREAM.zMin, 24, 4);
    this.streamBase = Float32Array.from(this.streamGeom.attributes.position.array);
    this.streamMesh = new THREE.Mesh(
      this.streamGeom,
      new THREE.MeshStandardMaterial({
        color: PALETTE.waterTeal,
        roughness: 0.25,
        metalness: 0.1,
        transparent: true,
        opacity: 0.92,
      }),
    );
    this.streamMesh.rotation.x = -Math.PI / 2;
    this.streamMesh.position.set(0, 0.03, (STREAM.zMin + STREAM.zMax) / 2);
    this.scene.add(this.streamMesh);

    for (const lane of STEPPING_LANES) {
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(lane.xMax - lane.xMin, 0.12, STREAM.zMax - STREAM.zMin),
        new THREE.MeshStandardMaterial({ color: PALETTE.mossStone, roughness: 0.9 }),
      );
      stone.position.set((lane.xMin + lane.xMax) / 2, 0.06, (STREAM.zMin + STREAM.zMax) / 2);
      stone.receiveShadow = true;
      this.scene.add(stone);
    }

    for (const tree of TREES) this.scene.add(makeTree(tree.x, tree.z, 1));
    const backdropTrees: Array<[number, number]> = [
      [-7.5, 8], [7.5, 8], [-8, 0], [8, 0], [-7.5, -8], [7.5, -8], [-2, -9.3], [2, -9.3],
    ];
    for (const [x, z] of backdropTrees) this.scene.add(makeTree(x, z, 1.3));

    this.scene.add(makeFlowerCluster(-4.2, 3.6, PALETTE.flowerRed, 7));
    this.scene.add(makeFlowerCluster(-2.6, 4.4, PALETTE.flowerPink, 6));
    this.scene.add(makeFlowerCluster(SEED.x, SEED.z, PALETTE.flowerPurple, 7));
    this.scene.add(makeFlowerCluster(3.6, 4.2, PALETTE.flowerPink, 5));

    this.gatePivot = makeGate();
    this.scene.add(this.gatePivot);

    this.player = new THREE.Group();
    const playerBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35, 0.9, 4, 8),
      new THREE.MeshStandardMaterial({ color: PALETTE.player, roughness: 0.7 }),
    );
    playerBody.position.y = 0.85;
    playerBody.castShadow = true;
    this.player.add(playerBody);
    this.scene.add(this.player);

    this.npc = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.4, 1.0, 4, 8),
      new THREE.MeshStandardMaterial({ color: PALETTE.npc, roughness: 0.4, emissive: PALETTE.npc, emissiveIntensity: 0.25 }),
    );
    this.npc.position.set(NPC.x, 0.9, NPC.z);
    this.npc.castShadow = true;
    this.scene.add(this.npc);

    this.seed = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: PALETTE.seed, emissive: PALETTE.seed, emissiveIntensity: 0.6, roughness: 0.3 }),
    );
    this.seed.position.set(SEED.x, 0.4, SEED.z);
    this.scene.add(this.seed);

    this.cameraX = this.player.position.x;
    this.cameraZ = this.player.position.z + 9;
    this.camera.position.set(this.cameraX, 6.5, this.cameraZ);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  render(state: GameState, dt: number): void {
    this.clock += dt;

    this.player.position.set(state.x, 0, state.z);
    this.player.rotation.y = state.facing;

    this.seed.visible = !state.hasSeed;
    if (!state.hasSeed) this.seed.position.y = 0.4 + Math.sin(this.clock * 2) * 0.06;

    const targetAngle = state.gateOpen ? Math.PI * 0.55 : 0;
    this.gatePivot.rotation.y = damp(this.gatePivot.rotation.y, targetAngle, 0.25, dt);

    const pos = this.streamGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = this.streamBase[i * 3];
      const by = this.streamBase[i * 3 + 1];
      pos.setZ(i, Math.sin(this.clock * 1.6 + bx * 1.5 + by * 1.2) * 0.03);
    }
    pos.needsUpdate = true;
    this.streamGeom.computeVertexNormals();

    const targetCamX = damp(this.cameraX, state.x, 0.2, dt);
    const targetCamZ = damp(this.cameraZ, state.z + 9, 0.2, dt);
    this.cameraX = targetCamX;
    this.cameraZ = targetCamZ;
    this.camera.position.set(this.cameraX, 6.5, this.cameraZ);
    this.camera.lookAt(state.x, 1, state.z - 1.5);

    this.renderer.render(this.scene, this.camera);
  }
}
