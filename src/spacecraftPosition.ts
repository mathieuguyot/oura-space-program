import { HighPrecisionVector } from "./referenceFrame";
import * as THREE from "three";

export interface TrajectoryPoint {
  jd: number;           // Julian Date
  dateString: string;   // Human-readable date
  position: HighPrecisionVector;  // km
  velocity: {           // km/s
    x: number;
    y: number;
    z: number;
  };
  lightTime: number;    // seconds
  range: number;        // km
  rangeRate: number;    // km/s
}

/**
 * Parses NASA Horizons ephemeris data for JUICE spacecraft
 * Format: Ecliptic J2000.0 reference frame, KM-S units
 */
export class TrajectoryParser {
  
  static parse(horizonsText: string): TrajectoryPoint[] {
    const points: TrajectoryPoint[] = [];
    const lines = horizonsText.split('\n');
    
    let inDataSection = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Start of data section
      if (line === '$$SOE') {
        inDataSection = true;
        continue;
      }
      
      // End of data section
      if (line === '$$EOE') {
        break;
      }
      
      if (!inDataSection || !line) continue;
      
      // Parse date line (contains JD and date string)
      if (line.includes('=') && line.includes('A.D.')) {
        const jdMatch = line.match(/^([\d.]+)/);
        const dateMatch = line.match(/A\.D\. (.+?) TDB/);
        
        if (!jdMatch || !dateMatch) continue;
        
        const jd = parseFloat(jdMatch[1]);
        const dateString = dateMatch[1];
        
        // Next 3 lines contain position, velocity, and LT/RG/RR
        const posLine = lines[++i]?.trim();
        const velLine = lines[++i]?.trim();
        const ltLine = lines[++i]?.trim();
        
        if (!posLine || !velLine || !ltLine) continue;
        
        // Parse position (X, Y, Z in km)
        const posMatch = posLine.match(/X\s*=\s*([-\d.E+]+)\s+Y\s*=\s*([-\d.E+]+)\s+Z\s*=\s*([-\d.E+]+)/);
        
        // Parse velocity (VX, VY, VZ in km/s)
        const velMatch = velLine.match(/VX\s*=\s*([-\d.E+]+)\s+VY\s*=\s*([-\d.E+]+)\s+VZ\s*=\s*([-\d.E+]+)/);
        
        // Parse light time, range, range rate
        const ltMatch = ltLine.match(/LT\s*=\s*([-\d.E+]+)\s+RG\s*=\s*([-\d.E+]+)\s+RR\s*=\s*([-\d.E+]+)/);
        
        if (!posMatch || !velMatch || !ltMatch) continue;
        
        // Horizons uses Ecliptic J2000: X, Y, Z
        // Your CelestialBody uses: X, Z, Y (Y and Z are swapped)
        // We need to match that coordinate system
        const x = parseFloat(posMatch[1]);
        const y = parseFloat(posMatch[2]);
        const z = parseFloat(posMatch[3]);
        
        const vx = parseFloat(velMatch[1]);
        const vy = parseFloat(velMatch[2]);
        const vz = parseFloat(velMatch[3]);
        
        points.push({
          jd,
          dateString,
          // Swap Y and Z to match your planet coordinate system
          position: new HighPrecisionVector(x, z, y),
          velocity: {
            x: vx,
            y: vz,  // Swap Y and Z for velocity too
            z: vy
          },
          lightTime: parseFloat(ltMatch[1]),
          range: parseFloat(ltMatch[2]),
          rangeRate: parseFloat(ltMatch[3])
        });
      }
    }
    
    return points;
  }
  
  /**
   * Interpolate position at a given Julian Date
   * Uses linear interpolation between two nearest points
   */
  static interpolatePosition(
    points: TrajectoryPoint[],
    targetJD: number
  ): { position: HighPrecisionVector; velocity: THREE.Vector3 } | null {
    
    if (points.length === 0) return null;
    if (targetJD < points[0].jd) return null;
    if (targetJD > points[points.length - 1].jd) return null;
    
    // Find bracketing points
    let i = 0;
    while (i < points.length - 1 && points[i + 1].jd < targetJD) {
      i++;
    }
    
    const p0 = points[i];
    const p1 = points[i + 1];
    
    // Linear interpolation factor
    const t = (targetJD - p0.jd) / (p1.jd - p0.jd);
    
    // Interpolate position
    const pos0 = p0.position.getFullPrecision();
    const pos1 = p1.position.getFullPrecision();
    
    const interpPos = new HighPrecisionVector(
      pos0.x + (pos1.x - pos0.x) * t,
      pos0.y + (pos1.y - pos0.y) * t,
      pos0.z + (pos1.z - pos0.z) * t
    );
    
    // Interpolate velocity
    const interpVel = new THREE.Vector3(
      p0.velocity.x + (p1.velocity.x - p0.velocity.x) * t,
      p0.velocity.y + (p1.velocity.y - p0.velocity.y) * t,
      p0.velocity.z + (p1.velocity.z - p0.velocity.z) * t
    );
    
    return { position: interpPos, velocity: interpVel };
  }
  
  /**
   * Convert Date to Julian Date
   */
  static dateToJulianDate(date: Date): number {
    const time = date.getTime();
    return (time / 86400000) + 2440587.5;
  }
  
  /**
   * Convert Julian Date to Date
   */
  static julianDateToDate(jd: number): Date {
    const time = (jd - 2440587.5) * 86400000;
    return new Date(time);
  }
}

// Example usage:
/*
const horizonsData = `... your horizons output ...`;
const trajectory = JUICETrajectoryParser.parse(horizonsData);

// Get position on a specific date
const date = new Date('2023-04-20');
const jd = JUICETrajectoryParser.dateToJulianDate(date);
const state = JUICETrajectoryParser.interpolatePosition(trajectory, jd);

if (state) {
  console.log('JUICE Position:', state.position.getFullPrecision());
  console.log('JUICE Velocity:', state.velocity);
}
*/