import * as THREE from "three";
import { ReferenceFrame, HighPrecisionVector } from "./referenceFrame";
import { TrajectoryParser, TrajectoryPoint } from "./spacecraftPosition";

export type SpacecraftConfig = {
  name: string;
  trajectoryData: TrajectoryPoint[];
  size?: number;
  color?: number;
  emissive?: number;
  emissiveIntensity?: number;
  showTrajectory?: boolean;
  trajectoryColor?: number;
  trajectoryOpacity?: number;
};

export class Spacecraft {
  name: string;
  size: number;
  trajectoryData: TrajectoryPoint[];
  frame: ReferenceFrame;
  mesh: THREE.Group;
  trajectoryLine: THREE.Line | null;
  
  // Current interpolated state
  private currentJD: number;
  private currentPosition: HighPrecisionVector;
  private currentVelocity: THREE.Vector3;

  constructor(config: SpacecraftConfig, scene: THREE.Scene) {
    this.name = config.name;
    this.size = config.size || 50; // Default size in km (for visibility)
    this.trajectoryData = config.trajectoryData;
    this.trajectoryLine = null;
    
    this.frame = new ReferenceFrame(config.name);
    this.currentPosition = new HighPrecisionVector();
    this.currentVelocity = new THREE.Vector3();
    
    // Initialize at first trajectory point
    if (this.trajectoryData.length > 0) {
      this.currentJD = this.trajectoryData[0].jd;
      this.currentPosition.copy(this.trajectoryData[0].position);
      this.currentVelocity.copy(new THREE.Vector3(this.trajectoryData[0].velocity.x, this.trajectoryData[0].velocity.y, this.trajectoryData[0].velocity.z));
    } else {
      this.currentJD = TrajectoryParser.dateToJulianDate(new Date());
    }

    // Create spacecraft mesh (simple representation)
    this.mesh = this.createSpacecraftMesh(config);
    scene.add(this.mesh);

    // Create trajectory line if requested
    if (config.showTrajectory !== false) {
      this.createTrajectoryLine(scene, config);
    }
  }

  private createSpacecraftMesh(config: SpacecraftConfig): THREE.Group {
    const group = new THREE.Group();

    // Main body (cube)
    const bodyGeometry = new THREE.BoxGeometry(this.size, this.size, this.size);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: config.color || 0xcccccc,
      emissive: config.emissive || 0x666666,
      emissiveIntensity: config.emissiveIntensity || 0.5,
      metalness: 0.8,
      roughness: 0.2,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    group.add(body);

    // Solar panels (two flat rectangles)
    const panelGeometry = new THREE.BoxGeometry(this.size * 3, this.size * 0.1, this.size * 1.5);
    const panelMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a3a5c,
      emissive: 0x0a1a2c,
      metalness: 0.9,
      roughness: 0.1,
    });
    
    const panelLeft = new THREE.Mesh(panelGeometry, panelMaterial);
    panelLeft.position.set(-this.size * 2, 0, 0);
    group.add(panelLeft);
    
    const panelRight = new THREE.Mesh(panelGeometry, panelMaterial);
    panelRight.position.set(this.size * 2, 0, 0);
    group.add(panelRight);

    // Antenna (cone)
    const antennaGeometry = new THREE.ConeGeometry(this.size * 0.5, this.size * 2, 8);
    const antennaMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x888888,
      metalness: 0.9,
      roughness: 0.1,
    });
    const antenna = new THREE.Mesh(antennaGeometry, antennaMaterial);
    antenna.position.set(0, this.size * 1.5, 0);
    antenna.rotation.x = Math.PI;
    group.add(antenna);

    return group;
  }

  private createTrajectoryLine(scene: THREE.Scene, config: SpacecraftConfig) {
    if (this.trajectoryData.length < 2) return;

    const points: THREE.Vector3[] = [];
    
    // Sample trajectory points (use every Nth point for performance)
    const step = Math.max(1, Math.floor(this.trajectoryData.length / 1000));
    
    for (let i = 0; i < this.trajectoryData.length; i += step) {
      const point = this.trajectoryData[i];
      const pos = point.position.getFullPrecision();
      points.push(pos);
    }
    
    // Add last point if not included
    if (points.length > 0) {
      const lastPoint = this.trajectoryData[this.trajectoryData.length - 1];
      const lastPos = lastPoint.position.getFullPrecision();
      points.push(lastPos);
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: config.trajectoryColor || 0xff9900,
      transparent: true,
      opacity: config.trajectoryOpacity || 0.4,
      linewidth: 2,
    });
    
    this.trajectoryLine = new THREE.Line(geometry, material);
    scene.add(this.trajectoryLine);
  }

  /**
   * Update spacecraft state based on a Date object
   */
  updateState(time: Date) {
    const jd = TrajectoryParser.dateToJulianDate(time);
    this.currentJD = jd;

    // Interpolate position and velocity from trajectory data
    const state = TrajectoryParser.interpolatePosition(this.trajectoryData, jd);
    
    if (state) {
      this.currentPosition.copy(state.position);
      this.currentVelocity.copy(state.velocity);
      this.frame.worldPosition.copy(this.currentPosition);
      this.frame.worldVelocity.copy(this.currentVelocity);
    }
  }

  /**
   * Update scene representation relative to camera origin
   */
  updateScene(originOffsetHP: HighPrecisionVector) {
    this.frame.update(0, originOffsetHP);
    
    // Update mesh position
    this.mesh.position.copy(this.frame.relativePosition);
    
    // Orient spacecraft along velocity vector
    if (this.currentVelocity.length() > 0.01) {
      const forward = this.currentVelocity.clone().normalize();
      const up = new THREE.Vector3(0, 1, 0);
      
      // If forward is too close to up, use different up vector
      if (Math.abs(forward.dot(up)) > 0.99) {
        up.set(0, 0, 1);
      }
      
      const right = new THREE.Vector3().crossVectors(up, forward).normalize();
      const actualUp = new THREE.Vector3().crossVectors(forward, right).normalize();
      
      // Create rotation matrix
      const rotMatrix = new THREE.Matrix4();
      rotMatrix.makeBasis(right, actualUp, forward);
      
      this.mesh.quaternion.setFromRotationMatrix(rotMatrix);
    }

    // Update trajectory line position (keep at origin in heliocentric frame)
    if (this.trajectoryLine) {
      const originPos = originOffsetHP.getFullPrecision();
      this.trajectoryLine.position.set(-originPos.x, -originPos.y, -originPos.z);
    }
  }

  /**
   * Get information about spacecraft state
   */
  getStateInfo(): {
    name: string;
    date: Date;
    position: THREE.Vector3;
    velocity: THREE.Vector3;
    speed: number;
    distanceFromSun: number;
  } {
    const pos = this.currentPosition.getFullPrecision();
    const speed = this.currentVelocity.length();
    const distanceFromSun = pos.length();
    
    return {
      name: this.name,
      date: TrajectoryParser.julianDateToDate(this.currentJD),
      position: pos,
      velocity: this.currentVelocity.clone(),
      speed,
      distanceFromSun,
    };
  }

  /**
   * Dispose of resources
   */
  dispose(scene: THREE.Scene) {
    scene.remove(this.mesh);
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });

    if (this.trajectoryLine) {
      scene.remove(this.trajectoryLine);
      this.trajectoryLine.geometry.dispose();
      if (this.trajectoryLine.material instanceof THREE.Material) {
        this.trajectoryLine.material.dispose();
      }
    }
  }
}

// Example usage:
/*
// Parse JUICE trajectory data
const horizonsData = `... your horizons output ...`;
const trajectoryPoints = JUICETrajectoryParser.parse(horizonsData);

// Create JUICE spacecraft
const juice = new Spacecraft({
  name: "JUICE",
  trajectoryData: trajectoryPoints,
  size: 100, // km (scaled for visibility)
  color: 0xeeeeee,
  emissive: 0x4488ff,
  emissiveIntensity: 0.3,
  showTrajectory: true,
  trajectoryColor: 0xff9900,
  trajectoryOpacity: 0.5,
}, scene);

// In your animation loop:
function animate() {
  const currentTime = new Date(simulationTime);
  
  // Update spacecraft
  juice.updateState(currentTime);
  juice.updateScene(cameraOriginOffset);
  
  // Get info for UI
  const info = juice.getStateInfo();
  console.log(`${info.name} speed: ${info.speed.toFixed(2)} km/s`);
  console.log(`Distance from Sun: ${(info.distanceFromSun / 1e6).toFixed(2)} million km`);
}
*/