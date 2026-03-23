import * as THREE from "three";
import { HighPrecisionVector } from "./referenceFrame";
import { ReferenceFrame } from "./referenceFrame";

export type PartType = "pod" | "engine" | "tank" | "solar" | "rcs";

export interface Part {
  id: string;
  type: PartType;
  mass: number; // kg
  position: THREE.Vector3; // relative to vessel origin
  rotation: THREE.Euler;
  mesh: THREE.Mesh;
  
  // Engine specifics
  thrustOutput?: number; // kN
  isp?: number; // specific impulse (seconds)
  isActive?: boolean;
  
  // Tank specifics
  fuelCapacity?: number; // kg
  fuelMass?: number; // kg
}

export class Spacecraft {
  name: string;
  parts: Part[] = [];
  frame: ReferenceFrame;
  scene: THREE.Scene;
  
  // Physics
  velocity: HighPrecisionVector;
  angularVelocity: THREE.Vector3; // rad/s
  mass: number;
  centerOfMass: THREE.Vector3;
  momentOfInertia: THREE.Vector3; // simplified as diagonal matrix
  
  // Mesh
  meshes: THREE.Mesh[] = [];
  
  constructor(name: string, scene: THREE.Scene) {
    this.name = name;
    this.scene = scene;
    this.velocity = new HighPrecisionVector();
    this.angularVelocity = new THREE.Vector3();
    this.centerOfMass = new THREE.Vector3();
    this.momentOfInertia = new THREE.Vector3(1, 1, 1);
    this.mass = 0;
    
    this.frame = new ReferenceFrame(name);
  }

  /**
   * Add a part to the spacecraft
   */
  addPart(type: PartType, mass: number, position: THREE.Vector3 = new THREE.Vector3()): Part {
    const part: Part = {
      id: `${type}_${this.parts.length}`,
      type,
      mass,
      position: position.clone(),
      rotation: new THREE.Euler(),
      mesh: this.createPartMesh(type, mass),
      isActive: false,
    };

    // Type-specific initialization
    if (type === "engine") {
      part.thrustOutput = 250; // kN
      part.isp = 350; // seconds
    } else if (type === "tank") {
      part.fuelCapacity = 360; // kg (like a basic fuel tank)
      part.fuelMass = part.fuelCapacity;
    } else if (type === "rcs") {
      part.thrustOutput = 10; // kN (weaker than main engines)
      part.isp = 240;
    }

    part.mesh.position.copy(position);
    this.scene.add(part.mesh);
    this.parts.push(part);

    this.recalculateMass();
    this.recalculateCenterOfMass();

    return part;
  }

  /**
   * Remove a part from the spacecraft
   */
  removePart(partId: string) {
    const index = this.parts.findIndex((p) => p.id === partId);
    if (index !== -1) {
      const part = this.parts[index];
      this.scene.remove(part.mesh);
      this.parts.splice(index, 1);
      this.recalculateMass();
      this.recalculateCenterOfMass();
    }
  }

  /**
   * Create visual mesh for a part
   */
  private createPartMesh(type: PartType, mass: number): THREE.Mesh {
    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;
    let scale = 1;

    switch (type) {
      case "pod":
        geometry = new THREE.SphereGeometry(0.4, 8, 8);
        material = new THREE.MeshStandardMaterial({ color: 0xcccccc });
        break;
      case "engine":
        geometry = new THREE.CylinderGeometry(0.3, 0.4, 1.5, 8);
        material = new THREE.MeshStandardMaterial({ color: 0xff6600 });
        break;
      case "tank":
        geometry = new THREE.CylinderGeometry(0.35, 0.35, 2, 8);
        material = new THREE.MeshStandardMaterial({ color: 0xff0000 });
        break;
      case "solar":
        geometry = new THREE.PlaneGeometry(2, 0.5);
        material = new THREE.MeshStandardMaterial({ color: 0x0066ff });
        break;
      case "rcs":
        geometry = new THREE.BoxGeometry(0.2, 0.2, 0.3);
        material = new THREE.MeshStandardMaterial({ color: 0x666666 });
        break;
    }

    const mesh = new THREE.Mesh(geometry, material);
    return mesh;
  }

  /**
   * Calculate total mass (dry mass + fuel)
   */
  private recalculateMass(): void {
    this.mass = this.parts.reduce((total, part) => {
      let partMass = part.mass;
      if (part.type === "tank" && part.fuelMass) {
        partMass += part.fuelMass;
      }
      return total + partMass;
    }, 0);
  }

  /**
   * Calculate center of mass
   */
  private recalculateCenterOfMass(): void {
    this.centerOfMass.set(0, 0, 0);
    let totalMass = 0;

    this.parts.forEach((part) => {
      let partMass = part.mass;
      if (part.type === "tank" && part.fuelMass) {
        partMass += part.fuelMass;
      }
      this.centerOfMass.addScaledVector(part.position, partMass);
      totalMass += partMass;
    });

    if (totalMass > 0) {
      this.centerOfMass.divideScalar(totalMass);
    }
  }

  /**
   * Recalculate moment of inertia (simplified as diagonal matrix)
   */
  private recalculateMomentOfInertia(): void {
    let ix = 0,
      iy = 0,
      iz = 0;

    this.parts.forEach((part) => {
      let partMass = part.mass;
      if (part.type === "tank" && part.fuelMass) {
        partMass += part.fuelMass;
      }

      const r = part.position.clone().sub(this.centerOfMass);
      const r2 = r.lengthSq();

      // Parallel axis theorem
      ix += partMass * (r.y * r.y + r.z * r.z);
      iy += partMass * (r.x * r.x + r.z * r.z);
      iz += partMass * (r.x * r.x + r.y * r.y);
    });

    this.momentOfInertia.set(Math.max(1, ix), Math.max(1, iy), Math.max(1, iz));
  }

  /**
   * Get total available thrust (kN)
   */
  getTotalThrust(): number {
    return this.parts
      .filter((p) => p.type === "engine" && p.isActive && p.thrustOutput)
      .reduce((total, p) => total + p.thrustOutput!, 0);
  }

  /**
   * Get total available fuel (kg)
   */
  getTotalFuel(): number {
    return this.parts
      .filter((p) => p.type === "tank")
      .reduce((total, p) => total + (p.fuelMass || 0), 0);
  }

  /**
   * Consume fuel from tanks
   */
  consumeFuel(amount: number): number {
    let consumed = 0;
    for (const part of this.parts) {
      if (part.type === "tank" && part.fuelMass! > 0) {
        const burn = Math.min(part.fuelMass!, amount - consumed);
        part.fuelMass! -= burn;
        consumed += burn;
        if (consumed >= amount) break;
      }
    }
    this.recalculateMass();
    return consumed;
  }

  /**
   * Apply thrust force
   */
  applyThrust(deltaTime: number): THREE.Vector3 {
    const thrust = this.getTotalThrust();
    if (thrust <= 0) return new THREE.Vector3();

    // Calculate fuel consumption: (thrust in Newtons) / (isp * g0)
    const g0 = 9.81;
    const avgIsp = this.parts
      .filter((p) => p.type === "engine" && p.isActive && p.isp)
      .reduce((sum, p) => sum + p.isp!, 0) / this.getTotalThrust();

    const fuelBurn = (thrust * 1000) / (avgIsp * g0) * deltaTime; // kg/s
    const fuelAvailable = this.getTotalFuel();

    const actualFuelBurn = Math.min(fuelBurn, fuelAvailable);
    this.consumeFuel(actualFuelBurn);

    // Return acceleration vector in vessel-forward direction
    // (this would be multiplied by vessel orientation in actual physics)
    const thrustForce = (actualFuelBurn / deltaTime) * (avgIsp * g0); // Newtons
    const acceleration = thrustForce / this.mass; // m/s^2

    return new THREE.Vector3(0, 0, acceleration);
  }

  /**
   * Apply RCS torque for attitude control
   */
  applyRCSTorque(input: THREE.Vector3, deltaTime: number): void {
    const rcsParts = this.parts.filter((p) => p.type === "rcs");
    if (rcsParts.length === 0) return;

    // Simplified: each RCS thruster applies torque
    const totalRcsThrust = rcsParts.reduce((sum, p) => sum + (p.thrustOutput || 0), 0);
    const torqueScale = (totalRcsThrust * 1000) * 0.5; // Newtons * moment arm

    const torque = new THREE.Vector3()
      .copy(input)
      .multiplyScalar(torqueScale);

    // Apply angular acceleration: α = τ / I
    const angularAccel = new THREE.Vector3(
      torque.x / this.momentOfInertia.x,
      torque.y / this.momentOfInertia.y,
      torque.z / this.momentOfInertia.z
    );

    this.angularVelocity.addScaledVector(angularAccel, deltaTime);
  }

  /**
   * Update spacecraft physics
   */
  update(deltaTime: number, originOffsetHP: HighPrecisionVector, gravity: THREE.Vector3 = new THREE.Vector3()) {
    // Update position from velocity
    this.frame.worldPosition.addScaledVector(
      this.velocity.getFullPrecision(),
      deltaTime
    );

    // Apply gravity
    this.velocity.addScaledVector(gravity, deltaTime);

    // Update rotation from angular velocity
    const rotation = new THREE.Vector3().copy(this.angularVelocity).multiplyScalar(deltaTime);
    const quat = new THREE.Quaternion();
    quat.setFromEuler(new THREE.Euler(rotation.x, rotation.y, rotation.z, "XYZ"));

    const currentQuat = new THREE.Quaternion();
    currentQuat.setFromEuler(new THREE.Euler(
      this.frame.worldRotation,
      0,
      0
    ));
    currentQuat.multiplyQuaternions(quat, currentQuat);

    // Update frame
    this.frame.update(deltaTime, originOffsetHP);

    // Update part positions relative to spacecraft
    this.parts.forEach((part) => {
      part.mesh.position.copy(this.frame.relativePosition).add(part.position);
      part.mesh.rotation.copy(part.rotation);
    });
  }

  /**
   * Get total dry mass (without fuel)
   */
  getDryMass(): number {
    return this.parts.reduce((total, part) => total + part.mass, 0);
  }

  /**
   * Get all meshes for rendering
   */
  getMeshes(): THREE.Mesh[] {
    return this.parts.map((p) => p.mesh);
  }
}