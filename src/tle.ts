import * as THREE from 'three';

// TLE Data structure
interface TLE {
  epochDate: Date;
  line1: string;
  line2: string;
}

// SGP4 propagation result
interface PropagationResult {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  error: boolean;
}

// Parse TLE epoch (2-digit or 4-digit year format)
function parseTLEEpoch(epochString: string): Date {
  const year = parseInt(epochString.substring(0, 2), 10);
  const dayOfYear = parseFloat(epochString.substring(2, 8));
  
  // Assume 2000s for 00-99
  const fullYear = year < 70 ? 2000 + year : 1900 + year;
  
  const date = new Date(fullYear, 0, 1);
  date.setDate(date.getDate() + dayOfYear - 1);
  
  return date;
}

// Parse TLE lines and extract epoch
function parseTLEs(tleData: string): TLE[] {
  const lines = tleData.trim().split('\n').filter(line => line.length > 0);
  const tles: TLE[] = [];
  
  for (let i = 0; i < lines.length; i += 2) {
    if (i + 1 < lines.length) {
      const line1 = lines[i].trim();
      const line2 = lines[i + 1].trim();
      
      // Extract epoch from line 1: columns 19-32 (YYDDD.FFFFFFFF format)
      const epochString = line1.substring(18, 32);
      const epochDate = parseTLEEpoch(epochString);
      
      tles.push({
        epochDate,
        line1,
        line2
      });
    }
  }
  
  return tles.sort((a, b) => a.epochDate.getTime() - b.epochDate.getTime());
}

// SGP4 simplified propagation (using Kepler elements)
function propagateWithSGP4(tle: TLE, targetDate: Date): PropagationResult {
  try {
    // Extract orbital elements from TLE line 2
    const line2 = tle.line2;
    
    const inclination = parseFloat(line2.substring(8, 16)) * (Math.PI / 180);
    const raan = parseFloat(line2.substring(17, 25)) * (Math.PI / 180); // Right Ascension of Ascending Node
    const eccentricity = parseFloat('0.' + line2.substring(26, 33));
    const argumentOfPerigee = parseFloat(line2.substring(34, 42)) * (Math.PI / 180);
    const meanAnomaly = parseFloat(line2.substring(43, 51)) * (Math.PI / 180);
    const meanMotion = parseFloat(line2.substring(52, 63)); // revolutions per day
    
    // Earth radius in km
    const EARTH_RADIUS = 6371;
    
    // Calculate semi-major axis
    const mu = 398600.4418; // Earth's gravitational parameter
    const n = (meanMotion * 2 * Math.PI) / 86400; // Convert to rad/sec
    const a = Math.pow(mu / (n * n), 1 / 3);
    
    // Time since epoch in minutes
    const timeDiff = (targetDate.getTime() - tle.epochDate.getTime()) / 60000;
    
    // Update mean anomaly
    const nUpdated = n * timeDiff / 60; // angular change in radians
    const M = meanAnomaly + nUpdated;
    
    // Solve Kepler's equation (Newton-Raphson)
    let E = M;
    for (let i = 0; i < 10; i++) {
      E = M + eccentricity * Math.sin(E);
    }
    
    // Calculate true anomaly
    const nu = 2 * Math.atan2(
      Math.sqrt(1 + eccentricity) * Math.sin(E / 2),
      Math.sqrt(1 - eccentricity) * Math.cos(E / 2)
    );
    
    // Distance from focus
    const r = (a * (1 - eccentricity * eccentricity)) / (1 + eccentricity * Math.cos(nu));
    
    // Position in orbital plane
    const xOrb = r * Math.cos(nu);
    const yOrb = r * Math.sin(nu);
    const zOrb = 0;
    
    // Rotation matrices for coordinate transformation
    const cosRaan = Math.cos(raan);
    const sinRaan = Math.sin(raan);
    const cosInc = Math.cos(inclination);
    const sinInc = Math.sin(inclination);
    const cosArgPer = Math.cos(argumentOfPerigee);
    const sinArgPer = Math.sin(argumentOfPerigee);
    
    // Transform to ECI coordinates
    const x = (cosRaan * cosArgPer - sinRaan * sinArgPer * cosInc) * xOrb +
              (-cosRaan * sinArgPer - sinRaan * cosArgPer * cosInc) * yOrb;
    
    const y = (sinRaan * cosArgPer + cosRaan * sinArgPer * cosInc) * xOrb +
              (-sinRaan * sinArgPer + cosRaan * cosArgPer * cosInc) * yOrb;
    
    const z = sinArgPer * sinInc * xOrb + cosArgPer * sinInc * yOrb;
    
    return {
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(0, 0, 0),
      error: false
    };
  } catch (e) {
    return {
      position: new THREE.Vector3(0, 0, 0),
      velocity: new THREE.Vector3(0, 0, 0),
      error: true
    };
  }
}

// Get satellite position at specific time with interpolation
function getSatellitePosition(tles: TLE[], targetDate: Date): THREE.Vector3 {
  // Find surrounding TLEs
  let tle1: TLE | null = null;
  let tle2: TLE | null = null;
  
  for (let i = 0; i < tles.length; i++) {
    if (tles[i].epochDate.getTime() <= targetDate.getTime()) {
      tle1 = tles[i];
    }
    if (tles[i].epochDate.getTime() >= targetDate.getTime() && !tle2) {
      tle2 = tles[i];
      break;
    }
  }
  
  // If exact match or before first TLE, use single TLE
  if (!tle2 || !tle1) {
    const tle = tle2 || tle1;
    if (!tle) return new THREE.Vector3(0, 0, 0);
    return propagateWithSGP4(tle, targetDate).position;
  }
  
  // If target is at exact epoch of a TLE, use that TLE
  if (Math.abs(targetDate.getTime() - tle1.epochDate.getTime()) < 1000) {
    return propagateWithSGP4(tle1, targetDate).position;
  }
  if (Math.abs(targetDate.getTime() - tle2.epochDate.getTime()) < 1000) {
    return propagateWithSGP4(tle2, targetDate).position;
  }
  
  // Interpolate between two TLEs
  const pos1 = propagateWithSGP4(tle1, targetDate).position;
  const pos2 = propagateWithSGP4(tle2, targetDate).position;
  
  // Linear interpolation factor
  const totalTime = tle2.epochDate.getTime() - tle1.epochDate.getTime();
  const elapsedTime = targetDate.getTime() - tle1.epochDate.getTime();
  const t = elapsedTime / totalTime;
  
  // Spherical linear interpolation (Slerp) for better orbital continuity
  return slerp(pos1, pos2, Math.max(0, Math.min(1, t)));
}

// Spherical linear interpolation
function slerp(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
  const dot = a.dot(b);
  const clampedDot = Math.max(-1, Math.min(1, dot));
  const theta = Math.acos(clampedDot) * t;
  
  const relative = b.clone().sub(a.clone().multiplyScalar(dot)).normalize();
  return a.clone().multiplyScalar(Math.cos(theta)).add(relative.multiplyScalar(Math.sin(theta)));
}

// Main function to get position for Three.js
export function createSatellitePositionGetter(tleDataString: string) {
  const tles = parseTLEs(tleDataString);
  
  return {
    getPosition: (date: Date): THREE.Vector3 => {
      return getSatellitePosition(tles, date);
    },
    getTLEs: () => tles,
    getEpochRange: () => ({
      start: tles[0]?.epochDate,
      end: tles[tles.length - 1]?.epochDate
    })
  };
}

// Usage example:
/*
const tleData = `1 38857U 12055A   18360.51050109 +.00000078 +00000-0 +00000-0 0  9998
2 38857 054.9188 176.6313 0001225 231.4020 128.5870 01.70473661038622
1 38857U 12055A   18361.09708400 +.00000078 +00000-0 +00000-0 0  9996
2 38857 054.9190 176.6151 0001231 231.3916 128.5969 01.70473661038635`;

const getter = createSatellitePositionGetter(tleData);
const position = getter.getPosition(new Date());
console.log(position); // THREE.Vector3 with X, Y, Z coordinates
*/