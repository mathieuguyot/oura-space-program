import * as THREE from "three";
import { ReferenceFrame, HighPrecisionVector } from "./referenceFrame";

export type CelestialBodyConfig = {
  name: string;
  parent: CelestialBody | null;
  radius: number;
  mass?: number;
  semiMajorAxis?: number;
  eccentricity?: number;
  inclination?: number;
  longitudeOfAscendingNode?: number;
  argumentOfPeriapsis?: number;
  meanAnomalyAtEpoch?: number;
  meanAnomalyAtEpochTime?: Date; // JavaScript Date object
  orbitSpeed?: number;
  rotationSpeed?: number;
  rotationAtEpoch?: number;
  rotationEpochTime?: Date;
  axialTilt?: number;
  sphereOfInfluence?: number;
  color?: number;
  emissive?: number;
  emissiveIntensity?: number;
};

export class CelestialBody {
  name: string;
  radius: number;
  mass: number;
  semiMajorAxis: number;
  eccentricity: number;
  inclination: number;
  longitudeOfAscendingNode: number;
  argumentOfPeriapsis: number;
  meanAnomalyAtEpoch: number;
  meanAnomalyAtEpochTime: Date;
  orbitSpeed: number;
  rotationSpeed: number;
  rotationAtEpoch: number;
  rotationEpochTime: Date;
  axialTilt: number;
  sphereOfInfluence: number;
  mesh: THREE.Mesh;
  soiMesh: THREE.Mesh;
  frame: ReferenceFrame;
  parent: CelestialBody | null;
  orbitLine: THREE.Line | null;

  constructor(config: CelestialBodyConfig, scene: THREE.Scene) {
    this.name = config.name;
    this.radius = config.radius;
    this.mass = config.mass || 1;
    this.semiMajorAxis = config.semiMajorAxis || 0;
    this.eccentricity = config.eccentricity || 0;
    this.inclination = (config.inclination || 0) * (Math.PI / 180);
    this.longitudeOfAscendingNode = (config.longitudeOfAscendingNode || 0) * (Math.PI / 180);
    this.argumentOfPeriapsis = (config.argumentOfPeriapsis || 0) * (Math.PI / 180);
    this.meanAnomalyAtEpoch = (config.meanAnomalyAtEpoch || 0) * (Math.PI / 180);
    
    this.meanAnomalyAtEpochTime = config.meanAnomalyAtEpochTime || new Date(2000, 0, 1, 12, 0, 0);
    
    this.orbitSpeed = config.orbitSpeed || 0;
    this.rotationSpeed = config.rotationSpeed || 0.01;
    this.rotationAtEpoch = config.rotationAtEpoch || 0;
    this.rotationEpochTime = config.rotationEpochTime || this.meanAnomalyAtEpochTime;
    this.axialTilt = (config.axialTilt || 0) * (Math.PI / 180);
    this.sphereOfInfluence = config.sphereOfInfluence || this.radius * 100;
    this.orbitLine = null;

    this.frame = new ReferenceFrame(config.name);
    this.frame.worldAngularVelocity = this.rotationSpeed;

    this.parent = config.parent || null;
    if (this.parent) {
      this.frame.parent = this.parent.frame;
    }

    const geometry = new THREE.SphereGeometry(this.radius, 32, 32);
    const material = new THREE.MeshStandardMaterial({
      color: config.color || 0xffffff,
      emissive: config.emissive || 0x000000,
      emissiveIntensity: config.emissiveIntensity || 0,
      roughness: 0.7,
      metalness: 0.3,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    scene.add(this.mesh);

    const soiGeo = new THREE.SphereGeometry(this.sphereOfInfluence, 16, 16);
    const soiMat = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      wireframe: true,
      transparent: true,
      opacity: 0.1,
    });
    this.soiMesh = new THREE.Mesh(soiGeo, soiMat);
    scene.add(this.soiMesh);

    if (this.semiMajorAxis > 0) {
      this.createOrbitLine(scene);
    }
  }

  solveKeplersEquation(M: number, e: number, iterations: number = 10): number {
    let E = M;
    for (let i = 0; i < iterations; i++) {
      E = M + e * Math.sin(E);
    }
    return E;
  }

  trueAnomalyFromEccentric(E: number, e: number): number {
    return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  }

  /**
   * Get orbital position at a specific time (Date object)
   */
  getOrbitalPositionAtTime(time: Date): THREE.Vector3 {
    const elapsedSeconds = (time.getTime() - this.meanAnomalyAtEpochTime.getTime()) / 1000;
    const meanAnomaly = this.meanAnomalyAtEpoch + this.orbitSpeed * elapsedSeconds;
    const normalizedMeanAnomaly = ((meanAnomaly % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    const E = this.solveKeplersEquation(normalizedMeanAnomaly, this.eccentricity);
    const nu = this.trueAnomalyFromEccentric(E, this.eccentricity);

    const r = this.semiMajorAxis * (1 - this.eccentricity * this.eccentricity) / 
              (1 + this.eccentricity * Math.cos(nu));

    const x = r * Math.cos(nu);
    const y = r * Math.sin(nu);
    const z = 0;

    const cosArgPeri = Math.cos(this.argumentOfPeriapsis);
    const sinArgPeri = Math.sin(this.argumentOfPeriapsis);
    const cosInc = Math.cos(this.inclination);
    const sinInc = Math.sin(this.inclination);
    const cosLan = Math.cos(this.longitudeOfAscendingNode);
    const sinLan = Math.sin(this.longitudeOfAscendingNode);

    const posX = (cosLan * cosArgPeri - sinLan * sinArgPeri * cosInc) * x +
                 (-cosLan * sinArgPeri - sinLan * cosArgPeri * cosInc) * y;
    const posY = (sinLan * cosArgPeri + cosLan * sinArgPeri * cosInc) * x +
                 (-sinLan * sinArgPeri + cosLan * cosArgPeri * cosInc) * y;
    const posZ = sinArgPeri * sinInc * x + cosArgPeri * sinInc * y;

    return new THREE.Vector3(posX, posZ, posY);
  }

  /**
   * Get rotation angle at a specific time (Date object)
   */
  getRotationAtTime(time: Date): number {
    const elapsedSeconds = (time.getTime() - this.rotationEpochTime.getTime()) / 1000;
    return this.rotationAtEpoch + this.rotationSpeed * elapsedSeconds;
  }

  createOrbitLine(scene: THREE.Scene) {
    const points: THREE.Vector3[] = [];
    const segments = 256;

    for (let i = 0; i <= segments; i++) {
      const M = (i / segments) * Math.PI * 2;
      const E = this.solveKeplersEquation(M, this.eccentricity);
      const nu = this.trueAnomalyFromEccentric(E, this.eccentricity);

      const r = this.semiMajorAxis * (1 - this.eccentricity * this.eccentricity) / 
                (1 + this.eccentricity * Math.cos(nu));

      const x = r * Math.cos(nu);
      const y = r * Math.sin(nu);
      const z = 0;

      const cosArgPeri = Math.cos(this.argumentOfPeriapsis);
      const sinArgPeri = Math.sin(this.argumentOfPeriapsis);
      const cosInc = Math.cos(this.inclination);
      const sinInc = Math.sin(this.inclination);
      const cosLan = Math.cos(this.longitudeOfAscendingNode);
      const sinLan = Math.sin(this.longitudeOfAscendingNode);

      const posX = (cosLan * cosArgPeri - sinLan * sinArgPeri * cosInc) * x +
                   (-cosLan * sinArgPeri - sinLan * cosArgPeri * cosInc) * y;
      const posY = (sinLan * cosArgPeri + cosLan * sinArgPeri * cosInc) * x +
                   (-sinLan * sinArgPeri + cosLan * cosArgPeri * cosInc) * y;
      const posZ = sinArgPeri * sinInc * x + cosArgPeri * sinInc * y;

      points.push(new THREE.Vector3(posX, posZ, posY));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ 
      color: 0x444444, 
      transparent: true, 
      opacity: 0.3 
    });
    this.orbitLine = new THREE.Line(geometry, material);
    scene.add(this.orbitLine);
  }

  /**
   * Update state based on a Date object
   */
  updateState(time: Date) {
    if (this.parent && this.orbitSpeed !== 0) {
      const orbitalPos = this.getOrbitalPositionAtTime(time);
      const parentPos = this.parent.frame.worldPosition;

      this.frame.worldPosition.set(
        parentPos.high.x + parentPos.low.x + orbitalPos.x,
        parentPos.high.y + parentPos.low.y + orbitalPos.y,
        parentPos.high.z + parentPos.low.z + orbitalPos.z
      );
    }

    this.frame.worldRotation = this.getRotationAtTime(time);
  }

  updateScene(originOffsetHP: HighPrecisionVector) {
    this.frame.update(0, originOffsetHP);

    this.mesh.position.copy(this.frame.relativePosition);
    this.mesh.rotation.y = this.frame.worldRotation;
    this.mesh.rotation.z = this.axialTilt;

    this.soiMesh.position.copy(this.frame.relativePosition);

    if (this.orbitLine && this.parent) {
      this.orbitLine.position.copy(this.parent.frame.relativePosition);
    }
  }
}