import * as THREE from "three";
import { GLTF, GLTFLoader } from "three/examples/jsm/Addons.js";

function disableTransparency(mat: THREE.Material) {
  mat.transparent = false; // Disable transparency
  mat.opacity = 1; // Force full opacity
  mat.alphaTest = 0; // Ignore alpha channel
  mat.depthWrite = true; // Make sure it writes to depth buffer
  mat.needsUpdate = true; // Update material
}

export class Part {
  root = new THREE.Object3D();
  anchors = [] as THREE.Object3D[];
  loaded = false;

  constructor(
    gltfPath: string,
    parent: THREE.Object3D,
    anchorsPositions: THREE.Vector3[]
  ) {
    const gltfLoader = new GLTFLoader();
    gltfLoader.load(gltfPath, (gltf: GLTF) => {
      this.root = gltf.scene;

      this.root.traverse((child: any) => {
        if (child.isMesh) {
          const material = child.material;
          if (Array.isArray(material)) {
            // Multiple materials
            material.forEach((mat) => disableTransparency(mat));
          } else {
            disableTransparency(material);
          }
        }
      });

      parent.add(this.root);

      for (const anchor of anchorsPositions) {
        const axesHelper = new THREE.AxesHelper();
        axesHelper.position.set(anchor.x, anchor.y, anchor.z);
        this.root.add(axesHelper);
        this.anchors.push(axesHelper);
      }
      this.loaded = true;
    });
  }

  connectTo(
    target: Part,
    anchorIndexThis: number,
    anchorIndexTarget: number,
    rotation: THREE.Euler | THREE.Quaternion | null
  ) {
    const anchorThis = this.anchors[anchorIndexThis];
    const anchorTarget = target.anchors[anchorIndexTarget];
    if (!anchorThis || !anchorTarget) return;

    this.root.updateMatrixWorld(true);
    target.root.updateMatrixWorld(true);

    // Get world positions of anchors
    const thisWorldPos = new THREE.Vector3();
    const targetWorldPos = new THREE.Vector3();
    anchorThis.getWorldPosition(thisWorldPos);
    anchorTarget.getWorldPosition(targetWorldPos);

    // Convert rotation to quaternion
    const rotationQuat =
      rotation instanceof THREE.Euler
        ? new THREE.Quaternion().setFromEuler(rotation)
        : rotation || new THREE.Quaternion();

    // Step 1: Rotate this part around its anchor point
    this.setRotationAroundPoint(thisWorldPos, rotationQuat);

    // Step 2: Update world position after rotation
    this.root.updateMatrixWorld(true);
    anchorThis.getWorldPosition(thisWorldPos);

    // Step 3: Calculate translation needed to align anchors
    const translation = new THREE.Vector3().subVectors(
      targetWorldPos,
      thisWorldPos
    );

    // Step 4: Apply translation to this part
    this.root.position.add(translation);
  }

  private setRotationAroundPoint(
    worldPoint: THREE.Vector3,
    quat: THREE.Quaternion
  ) {
    // Make sure matrices are updated
    this.root.updateMatrixWorld(true);

    const parent = this.root.parent;
    const localPoint = parent
      ? parent.worldToLocal(worldPoint.clone())
      : worldPoint.clone();

    // Step 1: Move object so the rotation center is at origin
    this.root.position.sub(localPoint);

    // Step 2: Set the absolute rotation (overwrite old rotation)
    this.root.quaternion.copy(quat);

    // Step 3: Apply rotation to the position (so the object rotates around the point)
    this.root.position.applyQuaternion(quat);

    // Step 4: Move back
    this.root.position.add(localPoint);

    this.root.updateMatrixWorld(true);
  }
}
