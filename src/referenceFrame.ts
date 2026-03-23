import * as THREE from "three";

/**
 * High-precision vector using two THREE.Vector3s
 * Stores position as: high + low
 * High components are rounded to nearest 1000000 unit
 * Low components store the fractional part
 * This maintains float32 precision for rendering while keeping high precision internally
 */
export class HighPrecisionVector {
  high: THREE.Vector3;
  low: THREE.Vector3;

  constructor(x: number = 0, y: number = 0, z: number = 0) {
    this.high = new THREE.Vector3();
    this.low = new THREE.Vector3();
    this.set(x, y, z);
  }

  set(x: number, y: number, z: number): this {
    const scale = 1000000; // Precision breakpoint
    
    this.high.x = Math.round(x / scale) * scale;
    this.high.y = Math.round(y / scale) * scale;
    this.high.z = Math.round(z / scale) * scale;

    this.low.x = x - this.high.x;
    this.low.y = y - this.high.y;
    this.low.z = z - this.high.z;

    return this;
  }

  add(vec: HighPrecisionVector | THREE.Vector3): this {
    if (vec instanceof HighPrecisionVector) {
      this.high.add(vec.high);
      this.low.add(vec.low);
    } else {
      this.low.add(vec);
    }
    this.normalize();
    return this;
  }

  addScaledVector(vec: THREE.Vector3, scale: number): this {
    this.low.addScaledVector(vec, scale);
    this.normalize();
    return this;
  }

  sub(vec: HighPrecisionVector | THREE.Vector3): this {
    if (vec instanceof HighPrecisionVector) {
      this.high.sub(vec.high);
      this.low.sub(vec.low);
    } else {
      this.low.sub(vec);
    }
    this.normalize();
    return this;
  }

  subVectors(a: HighPrecisionVector, b: HighPrecisionVector): this {
    this.high.subVectors(a.high, b.high);
    this.low.subVectors(a.low, b.low);
    this.normalize();
    return this;
  }

  // Normalize: redistribute values between high and low
  private normalize(): void {
    const scale = 1000000;
    
    for (let axis of ['x', 'y', 'z'] as const) {
      const total = this.high[axis] + this.low[axis];
      this.high[axis] = Math.round(total / scale) * scale;
      this.low[axis] = total - this.high[axis];
    }
  }

  copy(vec: HighPrecisionVector): this {
    this.high.copy(vec.high);
    this.low.copy(vec.low);
    return this;
  }

  clone(): HighPrecisionVector {
    const result = new HighPrecisionVector();
    result.copy(this);
    return result;
  }

  // Get the full precision value as a regular vector
  getFullPrecision(): THREE.Vector3 {
    return new THREE.Vector3().addVectors(this.high, this.low);
  }

  // Get low component relative to origin (for scene rendering)
  getRelativeToOrigin(originHigh: THREE.Vector3): THREE.Vector3 {
    return new THREE.Vector3().addVectors(
      new THREE.Vector3().subVectors(this.high, originHigh),
      this.low
    );
  }
}

export class ReferenceFrame {
  name: string;
  worldPosition: HighPrecisionVector;
  worldVelocity: THREE.Vector3;
  worldRotation: number;
  worldAngularVelocity: number;
  relativePosition: THREE.Vector3;
  parent: ReferenceFrame | null;

  constructor(name: string) {
    this.name = name;
    this.worldPosition = new HighPrecisionVector();
    this.worldVelocity = new THREE.Vector3();
    this.worldRotation = 0; // Y-axis rotation
    this.worldAngularVelocity = 0; // rad/s
    this.relativePosition = new THREE.Vector3();
    this.parent = null;
  }

  update(_deltaTime: number, originOffsetHP: HighPrecisionVector) {
    // Compute relative position: worldPosition minus camera origin offset
    // Using high precision for the computation
    const diff = new HighPrecisionVector();
    diff.subVectors(this.worldPosition, originOffsetHP);
    this.relativePosition.copy(diff.getFullPrecision());
  }

  localToWorld(localPos: THREE.Vector3): HighPrecisionVector {
    const rotated = new THREE.Vector3(
      Math.cos(this.worldRotation) * localPos.x -
        Math.sin(this.worldRotation) * localPos.z,
      localPos.y,
      Math.sin(this.worldRotation) * localPos.x +
        Math.cos(this.worldRotation) * localPos.z
    );
    const result = this.worldPosition.clone();
    result.add(rotated);
    return result;
  }

  localVelocityToWorld(localPos: THREE.Vector3, localVel: THREE.Vector3) {
    const radius = Math.sqrt(localPos.x ** 2 + localPos.z ** 2);
    const rotVel = new THREE.Vector3(
      -Math.sin(this.worldRotation) * radius * this.worldAngularVelocity,
      0,
      Math.cos(this.worldRotation) * radius * this.worldAngularVelocity
    );
    const rotatedVel = new THREE.Vector3(
      Math.cos(this.worldRotation) * localVel.x -
        Math.sin(this.worldRotation) * localVel.z,
      localVel.y,
      Math.sin(this.worldRotation) * localVel.x +
        Math.cos(this.worldRotation) * localVel.z
    );
    return rotatedVel.add(rotVel).add(this.worldVelocity);
  }

  getAbsoluteWorldPosition(): HighPrecisionVector {
    if (!this.parent) {
      return this.worldPosition.clone();
    }
    const parentAbsPos = this.parent.getAbsoluteWorldPosition();
    const result = parentAbsPos.clone();
    result.add(this.worldPosition);
    return result;
  }
}