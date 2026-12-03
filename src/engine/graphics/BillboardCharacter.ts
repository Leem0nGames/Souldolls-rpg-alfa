import * as THREE from 'three';
import { calculateSpriteGrid } from '../assets/spriteSlicer';

export interface SpriteSheetConfig {
  cols: number;
  rows: number;
  rowMapping?: {
    down: number;
    left: number;
    right: number;
    up: number;
  };
  frameInterval?: number; // seconds per animation frame
  /** Frame column shown at rest (RPG Maker XP standard: column 1). */
  idleFrame?: number;
  /** Sequence of column indices for walk cycle (e.g. [1, 0, 3, 0]). */
  walkFrames?: number[];
  /** Sequence of column indices for idle cycle (e.g. [0, 2]). */
  idleFrames?: number[];
  /** Seconds per idle animation frame (default: 0.45s). */
  idleInterval?: number;
  /** Named animations definition dictionary. */
  animations?: Record<string, string[]>;
  /** Half-texel UV frame inset in px to prevent neighbour-frame edge bleed (0 = off). */
  frameInsetPx?: number;
  /** PBR material tuning per asset (defaults: normalScale 0.7, roughness 0.85, metalness 0.05). */
  material?: { normalScale?: number; roughness?: number; metalness?: number };
  /**
   * Sprite pivot within its frame, data-driven from the asset catalog.
   * x: 0 = left edge, 0.5 = center, 1 = right edge.
   * y: 0 = feet at ground level, 0.5 = centered, 1 = top at ground level.
   */
  anchor?: { x: number; y: number };
}

/**
 * BillboardCharacter renders a 2.5D pixel-art character sprite in the 3D world.
 * Adapts to RPG Maker XP sheets (4 directions x 4 frames), performs camera-relative
 * direction calculation, cylindrical billboarding, and guarantees foot anchoring.
 */
export class BillboardCharacter {
  public mesh: THREE.Group;
  public spriteMesh: THREE.Mesh;
  public shadowMesh: THREE.Mesh;
  public material: THREE.MeshStandardMaterial;

  private texture: THREE.Texture;
  private config: SpriteSheetConfig & {
    cols: number;
    rows: number;
    rowMapping: { down: number; left: number; right: number; up: number };
    frameInterval: number;
    idleFrame: number;
    idleInterval: number;
    frameInsetPx: number;
    anchor: { x: number; y: number };
    material: { normalScale?: number; roughness?: number; metalness?: number };
  };

  private currentFrame = 0; // test: show first frame
  private currentRow = 0;   // 0 = Down/Front
  private animTimer = 0;
  private idleTimer = 0;
  private walkIndex = 0;
  private idleIndex = 0;

  public getCurrentFrame(): number { return this.currentFrame; }
  public getCurrentRow(): number { return this.currentRow; }
  public getAnimTimer(): number { return this.animTimer; }
  public getFrameInterval(): number { return this.config.frameInterval; }
  public getCols(): number { return this.config.cols; }
  public getRows(): number { return this.config.rows; }

  // Flash timer for hit effects
  private flashTimer = 0;
  private flashColor = new THREE.Color(0xff4444);
  private normalColor = new THREE.Color(0xffffff);

  private normalTexture?: THREE.Texture;

  constructor(
    texture: THREE.Texture,
    width = 1.3,
    height = 1.95,
    customConfig?: Partial<SpriteSheetConfig>,
    normalTexture?: THREE.Texture
  ) {
    this.mesh = new THREE.Group();

    // Default to standard RPG Maker XP format: 4 columns x 4 rows
    this.config = {
      cols: customConfig?.cols ?? 4,
      rows: customConfig?.rows ?? 4,
      rowMapping: customConfig?.rowMapping ?? {
        down: 0,
        left: 1,
        right: 2,
        up: 3,
      },
      frameInterval: customConfig?.frameInterval ?? 0.14,
      idleFrame: customConfig?.idleFrame ?? 0,
      walkFrames: customConfig?.walkFrames,
      idleFrames: customConfig?.idleFrames,
      idleInterval: customConfig?.idleInterval ?? 0.45,
      animations: customConfig?.animations,
      frameInsetPx: customConfig?.frameInsetPx ?? 0,
      anchor: customConfig?.anchor ?? { x: 0.5, y: 0 },
      material: customConfig?.material ?? {},
    };

    // Use the texture directly (no clone) so async external loads update it in place.
    this.texture = texture;
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.needsUpdate = true;
    this.texture.repeat.set(1 / this.config.cols, 1 / this.config.rows);

    let normalMap: THREE.Texture | undefined = undefined;
    if (normalTexture) {
      const normClone = normalTexture.clone();
      normClone.wrapS = THREE.RepeatWrapping;
      normClone.wrapT = THREE.RepeatWrapping;
      normClone.needsUpdate = true;
      normClone.repeat.set(1 / this.config.cols, 1 / this.config.rows);
      this.normalTexture = normClone;
      normalMap = normClone;
    }

    // Initial UV offset (configured idleFrame, Row 0 = Down)
    this.updateUVOffset(this.config.idleFrame, this.config.rowMapping.down);

    // 1. Plane Geometry anchored per catalog anchor (default: feet at y=0)
    const planeGeo = new THREE.PlaneGeometry(width, height);
    planeGeo.translate(
      width * (this.config.anchor.x - 0.5),
      height * (0.5 - this.config.anchor.y),
      0
    );

    this.material = new THREE.MeshStandardMaterial({
      map: this.texture,
      ...(normalMap ? { normalMap } : {}),
      normalScale: new THREE.Vector2(
        this.config.material.normalScale ?? 0.65,
        this.config.material.normalScale ?? 0.65
      ),
      transparent: false, // Opaque cutout: alphaTest handles the alpha gracefully (fewer sort artifacts)
      alphaTest: 0.5, // Eliminates dark transparent halos in WebGL
      roughness: this.config.material.roughness ?? 0.45,
      metalness: this.config.material.metalness ?? 0.05,
      emissive: new THREE.Color(0x302b26), // Ambient tone keeps pixel-art vibrant and readable in shadow
      side: THREE.DoubleSide,
    });

    this.spriteMesh = new THREE.Mesh(planeGeo, this.material);
    this.spriteMesh.castShadow = true;
    // HD-2D standard: sprites darken when standing inside terrain/prop shadows
    this.spriteMesh.receiveShadow = true;
    this.mesh.add(this.spriteMesh);

    // 2. Subtle 3D ground shadow decal at feet
    const shadowGeo = new THREE.PlaneGeometry(width * 0.75, width * 0.45);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.02; // Just above terrain surface
    this.mesh.add(this.shadowMesh);
  }

  /**
   * Updates UV coordinates to display the exact column (frame) and row (direction).
   * Applies an optional half-texel inset so fractional frame grids (AI sheets)
   * never sample texels belonging to a neighbouring frame at the borders.
   */
  private updateUVOffset(col: number, row: number) {
    this.currentFrame = col;
    this.currentRow = row;

    const image = this.texture.image as
      | { width?: number; height?: number }
      | undefined;
    const sheetW =
      image && typeof image.width === 'number' && image.width > 0 ? image.width : 0;
    const sheetH =
      image && typeof image.height === 'number' && image.height > 0 ? image.height : 0;

    let insetU = 0;
    let insetV = 0;
    if (this.config.frameInsetPx > 0 && sheetW > 0 && sheetH > 0) {
      insetU = this.config.frameInsetPx / sheetW;
      insetV = this.config.frameInsetPx / sheetH;
    }

    const u = col / this.config.cols + insetU;
    const v = 1 - (row + 1) / this.config.rows + insetV;

    const repeatU = 1 / this.config.cols - 2 * insetU;
    const repeatV = 1 / this.config.rows - 2 * insetV;

    this.texture.repeat.set(repeatU, repeatV);
    this.texture.offset.set(u, v);
    if (this.normalTexture) {
      this.normalTexture.repeat.set(repeatU, repeatV);
      this.normalTexture.offset.set(u, v);
    }
  }

  private baseScaleX = 1.0;
  private baseScaleY = 1.0;
  private lastFacingRow = 1;

  /**
   * Updates the character's texture (e.g., after loading an external asset or workshop edit).
   */
  public updateTexture(newTexture: THREE.Texture, newNormalTexture?: THREE.Texture) {
    this.texture = newTexture;
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.needsUpdate = true;

    const img = newTexture.image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number } | undefined;
    const w = img?.naturalWidth || img?.width || 128;
    const h = img?.naturalHeight || img?.height || 192;
    const grid = calculateSpriteGrid(w, h, this.config.cols, this.config.rows);
    this.config.cols = grid.cols;
    this.config.rows = grid.rows;

    this.texture.repeat.set(1 / this.config.cols, 1 / this.config.rows);
    this.material.map = newTexture;

    if (newNormalTexture) {
      const normClone = newNormalTexture.clone();
      normClone.wrapS = THREE.RepeatWrapping;
      normClone.wrapT = THREE.RepeatWrapping;
      normClone.needsUpdate = true;
      normClone.repeat.set(1 / this.config.cols, 1 / this.config.rows);
      this.normalTexture = normClone;
      this.material.normalMap = normClone;
    }

    this.material.needsUpdate = true;
    this.updateUVOffset(this.currentFrame, this.currentRow);
  }

  /**
   * Directly updates orientation and animation using normalized 2D movement input (-1 to 1)
   * relative to camera screen space. This guarantees 100% mathematical alignment:
   * moveInput.x < 0 -> Screen LEFT
   * moveInput.x > 0 -> Screen RIGHT
   * moveInput.y > 0 -> Screen UP (away from camera)
   * moveInput.y < 0 -> Screen DOWN (towards camera)
   */
  public updateWithInput(
    dt: number,
    isMoving: boolean,
    moveInput: { x: number; y: number },
    cameraYaw: number,
    speed: number
  ) {
    // 1. Cylindrical billboarding: Sprite normal always faces camera
    this.spriteMesh.rotation.y = cameraYaw + Math.PI;

    const moving = isMoving && (moveInput.x !== 0 || moveInput.y !== 0);
    const targetRow = this.resolveFacingRow(moving, moveInput.x, moveInput.y);

    this.advanceAnimation(dt, moving, targetRow, speed);
    this.handleHitFlash(dt);
  }

  /**
   * Calculates camera-relative direction for entities moving with a world angle (NPCs, enemies).
   */
  public update(dt: number, isMoving: boolean, facingAngle: number, cameraYaw: number, speed: number = 4.0) {
    this.spriteMesh.rotation.y = cameraYaw + Math.PI;

    // Project world facing direction onto screen axes
    const fwdX = Math.sin(cameraYaw);
    const fwdZ = Math.cos(cameraYaw);
    const rightX = -Math.cos(cameraYaw);
    const rightZ = Math.sin(cameraYaw);

    const vWorldX = Math.sin(facingAngle);
    const vWorldZ = Math.cos(facingAngle);

    const projRight = vWorldX * rightX + vWorldZ * rightZ;
    const projUp = vWorldX * fwdX + vWorldZ * fwdZ;

    const targetRow = this.resolveFacingRow(isMoving, projRight, projUp);

    this.advanceAnimation(dt, isMoving, targetRow, speed);
    this.handleHitFlash(dt);
  }

  /**
   * Selects the spritesheet row (direction) from screen-space projection.
   * Mirrors horizontally when the sheet shares a single side row (left === right).
   */
  private resolveFacingRow(isMoving: boolean, screenX: number, screenY: number): number {
    if (!isMoving) return this.lastFacingRow;

    let targetRow = this.lastFacingRow;

    if (Math.abs(screenX) > Math.abs(screenY)) {
      if (screenX < 0) {
        // Facing screen LEFT
        targetRow = this.config.rowMapping.left;
        // If sheet only has 1 side row (left === right), mirror horizontally
        if (this.config.rowMapping.left === this.config.rowMapping.right) {
          this.spriteMesh.scale.x = -Math.abs(this.baseScaleX);
        } else {
          this.spriteMesh.scale.x = Math.abs(this.baseScaleX);
        }
      } else {
        // Facing screen RIGHT
        targetRow = this.config.rowMapping.right;
        this.spriteMesh.scale.x = Math.abs(this.baseScaleX);
      }
    } else {
      // screenY > 0: away from camera (back); screenY <= 0: towards camera (front)
      targetRow = screenY > 0 ? this.config.rowMapping.up : this.config.rowMapping.down;
      this.spriteMesh.scale.x = Math.abs(this.baseScaleX);
    }

    this.lastFacingRow = targetRow;
    return targetRow;
  }

  /**
   * Advances the walk cycle while moving (cycles walkFrames like [1, 0, 3, 0] or sequential columns);
   * cycles idleFrames like [0, 2] or stays at idleFrame when at rest.
   */
  private advanceAnimation(dt: number, isMoving: boolean, targetRow: number, speed: number) {
    const walkFrames =
      this.config.walkFrames && this.config.walkFrames.length > 0 ? this.config.walkFrames : null;
    const idleFrames =
      this.config.idleFrames && this.config.idleFrames.length > 0 ? this.config.idleFrames : null;

    if (isMoving) {
      // Modulate animation speed by player velocity
      const speedFactor = Math.max(0.5, Math.min(2.0, speed / 4.0));
      this.animTimer += dt * speedFactor;
      if (this.animTimer >= this.config.frameInterval) {
        this.animTimer = 0;
        if (walkFrames) {
          this.walkIndex = (this.walkIndex + 1) % walkFrames.length;
          this.currentFrame = walkFrames[this.walkIndex];
        } else {
          this.currentFrame = (this.currentFrame + 1) % this.config.cols;
        }
      }
      this.idleTimer = 0;
      this.idleIndex = 0;
    } else {
      if (idleFrames) {
        this.idleTimer += dt;
        if (this.idleTimer >= this.config.idleInterval) {
          this.idleTimer = 0;
          this.idleIndex = (this.idleIndex + 1) % idleFrames.length;
        }
        this.currentFrame = idleFrames[this.idleIndex];
      } else {
        this.currentFrame = this.config.idleFrame;
        this.idleTimer = 0;
      }
      this.animTimer = 0;
      this.walkIndex = 0;
    }

    this.updateUVOffset(this.currentFrame, targetRow);
  }

  /** Shared hit-flash decay handling across both update paths. */
  private handleHitFlash(dt: number) {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.material.color.copy(this.normalColor);
      }
    }
  }

  /**
   * Triggers a hit recoil / red flash on the billboard material.
   */
  public triggerHitFlash(duration = 0.15) {
    this.flashTimer = duration;
    this.material.color.copy(this.flashColor);
  }

  /**
   * Scales the billboard (e.g. for larger monsters or small pets).
   */
  public setScale(x: number, y: number) {
    this.spriteMesh.scale.set(x, y, 1);
    this.shadowMesh.scale.set(x, x, 1);
  }

  public dispose() {
    this.spriteMesh.geometry.dispose();
    this.shadowMesh.geometry.dispose();
    this.material.dispose();
    (this.shadowMesh.material as THREE.Material).dispose();
    // Do not dispose shared texture (loaded by SpriteLoader).
  }
}
