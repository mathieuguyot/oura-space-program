import * as THREE from "three";
import { CelestialBody } from "./referencePlanet";
import { Earth } from "./earthGlobe";
import { TexturedCelestialBody } from "./texturedCelestialBody";

export function createRealSolarSystem(scene: THREE.Scene) {
  const day = 86400; // seconds
  const year = 365.25 * day;

  // Mean motion (rad/s) from orbital period in days
  const meanMotion = (periodDays: number) => (2 * Math.PI) / (periodDays * day);
  const meanMotionRev = (rotationHours: number) =>
    (2 * Math.PI) / (rotationHours * 3600);

  const J2000 = new Date(2000, 0, 1, 12, 0, 0);

  // Helper to convert degrees to radians
  const deg2rad = (deg: number) => (deg * Math.PI) / 180;

  const sun = new TexturedCelestialBody(
    {
      name: "Sun",
      parent: null,
      radius: 696_340,
      color: 0xffcc00,
      emissive: 0xffaa00,
      emissiveIntensity: 0.5,
      rotationSpeed: (2 * Math.PI) / (600 * 3600),
      rotationAtEpoch: deg2rad(84.176), // W0 at J2000
      rotationEpochTime: J2000,
      textureUrl: "/planets/sun_8k.jpg",
    },
    scene
  );

  const mercury = new TexturedCelestialBody(
    {
      name: "Mercury",
      parent: sun,
      radius: 2439,
      semiMajorAxis: 57910000,
      eccentricity: 0.20563,
      inclination: 7.005,
      longitudeOfAscendingNode: 48.331,
      argumentOfPeriapsis: 29.124,
      meanAnomalyAtEpoch: 174.796,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(87.97),
      rotationSpeed: meanMotionRev(1407.5),
      rotationAtEpoch: deg2rad(329.71), // W0 at J2000
      rotationEpochTime: J2000,
      axialTilt: 0.034,
      color: 0x888888,
      textureUrl: "/planets/mercury_8k.jpg",
    },
    scene
  );

  const venus = new TexturedCelestialBody(
    {
      name: "Venus",
      parent: sun,
      radius: 6_052,
      semiMajorAxis: 108210000,
      eccentricity: 0.006772,
      inclination: 3.39458,
      longitudeOfAscendingNode: 76.68,
      argumentOfPeriapsis: 54.884,
      meanAnomalyAtEpoch: 50.115,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(224.701),
      rotationSpeed: -meanMotionRev(5832.5),
      rotationAtEpoch: deg2rad(160.2), // W0 at J2000
      rotationEpochTime: J2000,
      axialTilt: 177.36,
      color: 0xffc080,
      textureUrl: "/planets/venus_8k.jpg",
    },
    scene
  );

  const earth = new TexturedCelestialBody(
    {
      name: "Earth",
      parent: sun,
      radius: 6371,
      semiMajorAxis: 149598023,
      eccentricity: 0.0167086,
      inclination: 0.00005,
      longitudeOfAscendingNode: -11.26064,
      argumentOfPeriapsis: 114.20783,
      meanAnomalyAtEpoch: 358.617,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(365.25),
      rotationSpeed: meanMotionRev(23.93),
      rotationAtEpoch: deg2rad(190.147), // W0 at J2000
      rotationEpochTime: J2000,
      axialTilt: 23.44,
      color: 0x2266ff,
      textureUrl: "/planets/earth_8k.jpg",
    },
    scene
  );

  const moon = new TexturedCelestialBody(
    {
      name: "Moon",
      parent: earth,
      radius: 1_737,
      semiMajorAxis: 384_400,
      eccentricity: 0.0549,
      inclination: 5.145,
      longitudeOfAscendingNode: 125.08,
      argumentOfPeriapsis: 318.15,
      meanAnomalyAtEpoch: 135.27,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(27.32),
      rotationSpeed: (2 * Math.PI) / (655.7 * 3600),
      rotationAtEpoch: deg2rad(38.317), // W0 at J2000
      rotationEpochTime: J2000,
      axialTilt: 6.69,
      color: 0xbbbbbb,
      textureUrl: "/planets/moon_8k.jpg",
    },
    scene
  );

  const mars = new TexturedCelestialBody(
    {
      name: "Mars",
      parent: sun,
      radius: 3389.5,
      semiMajorAxis: 227939366,
      eccentricity: 0.0934,
      inclination: 1.85,
      longitudeOfAscendingNode: 49.57854,
      argumentOfPeriapsis: 286.5,
      meanAnomalyAtEpoch: 19.412,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(687),
      rotationSpeed: meanMotionRev(24.62),
      rotationAtEpoch: deg2rad(176.63), // W0 at J2000 (IAU 2015)
      rotationEpochTime: J2000,
      axialTilt: 25.19,
      color: 0xff5533,
      textureUrl: "/planets/mars_8k.jpg",
      glowIntensity: 1,
      glowColor: 0xffaa88,
    },
    scene
  );

  const phobos = new CelestialBody(
    {
      name: "Phobos",
      parent: mars,
      radius: 11.3,
      semiMajorAxis: 9_376,
      eccentricity: 0.0151,
      inclination: 1.093,
      meanAnomalyAtEpoch: 92.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(0.3189),
      rotationSpeed: (2 * Math.PI) / (7.65 * 3600),
      rotationAtEpoch: deg2rad(35.06), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x999999,
    },
    scene
  );

  const deimos = new CelestialBody(
    {
      name: "Deimos",
      parent: mars,
      radius: 6.2,
      semiMajorAxis: 23_463,
      eccentricity: 0.00033,
      inclination: 0.93,
      meanAnomalyAtEpoch: 273.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(1.2624),
      rotationSpeed: (2 * Math.PI) / (30.3 * 3600),
      rotationAtEpoch: deg2rad(79.41), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x777777,
    },
    scene
  );

  const jupiter = new TexturedCelestialBody(
    {
      name: "Jupiter",
      parent: sun,
      radius: 69_911,
      semiMajorAxis: 778479000,
      eccentricity: 0.0489,
      inclination: 1.305,
      longitudeOfAscendingNode: 100.464,
      argumentOfPeriapsis: 273.867,
      meanAnomalyAtEpoch: 20.02,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(4332.59),
      rotationSpeed: (2 * Math.PI) / (9.93 * 3600),
      rotationAtEpoch: deg2rad(268.057), // W0 at J2000 (System III)
      rotationEpochTime: J2000,
      axialTilt: 3.13,
      color: 0xcc9944,
      textureUrl: "/planets/jupiter_8k.jpg",
    },
    scene
  );

  const io = new CelestialBody(
    {
      name: "Io",
      parent: jupiter,
      radius: 1_821,
      semiMajorAxis: 421_700,
      eccentricity: 0.0041,
      inclination: 0.05,
      meanAnomalyAtEpoch: 283.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(1.769),
      rotationSpeed: (2 * Math.PI) / (42.46 * 3600),
      rotationAtEpoch: deg2rad(200.39), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xffdd66,
    },
    scene
  );

  const europa = new CelestialBody(
    {
      name: "Europa",
      parent: jupiter,
      radius: 1_560,
      semiMajorAxis: 671_100,
      eccentricity: 0.009,
      inclination: 0.47,
      meanAnomalyAtEpoch: 144.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(3.551),
      rotationSpeed: (2 * Math.PI) / (85.23 * 3600),
      rotationAtEpoch: deg2rad(36.022), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xccccbb,
    },
    scene
  );

  const ganymede = new CelestialBody(
    {
      name: "Ganymede",
      parent: jupiter,
      radius: 2_634,
      semiMajorAxis: 1_070_400,
      eccentricity: 0.0013,
      inclination: 0.2,
      meanAnomalyAtEpoch: 34.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(7.155),
      rotationSpeed: (2 * Math.PI) / (171.71 * 3600),
      rotationAtEpoch: deg2rad(44.064), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xaaaaaa,
    },
    scene
  );

  const callisto = new CelestialBody(
    {
      name: "Callisto",
      parent: jupiter,
      radius: 2_410,
      semiMajorAxis: 1_882_700,
      eccentricity: 0.0074,
      inclination: 0.2,
      meanAnomalyAtEpoch: 288.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(16.689),
      rotationSpeed: (2 * Math.PI) / (400.54 * 3600),
      rotationAtEpoch: deg2rad(259.51), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x666666,
    },
    scene
  );

  const saturn = new TexturedCelestialBody(
    {
      name: "Saturn",
      parent: sun,
      radius: 58_232,
      semiMajorAxis: 1_426_725_400,
      eccentricity: 0.0565,
      inclination: 2.484,
      longitudeOfAscendingNode: 113.7,
      argumentOfPeriapsis: 339.4,
      meanAnomalyAtEpoch: 317.02,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(10_759),
      rotationSpeed: (2 * Math.PI) / (10.66 * 3600),
      rotationAtEpoch: deg2rad(38.9), // W0 at J2000 (System III)
      rotationEpochTime: J2000,
      axialTilt: 26.73,
      color: 0xffdd88,
      textureUrl: "/planets/saturn_8k.jpg",
    },
    scene
  );

  const titan = new CelestialBody(
    {
      name: "Titan",
      parent: saturn,
      radius: 2_574,
      semiMajorAxis: 1_221_870,
      eccentricity: 0.0288,
      inclination: 0.3,
      meanAnomalyAtEpoch: 99.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(15.945),
      rotationSpeed: (2 * Math.PI) / (382.69 * 3600),
      rotationAtEpoch: deg2rad(186.5), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xffaa66,
    },
    scene
  );

  const rhea = new CelestialBody(
    {
      name: "Rhea",
      parent: saturn,
      radius: 764,
      semiMajorAxis: 527_108,
      eccentricity: 0.00118,
      inclination: 0.34,
      meanAnomalyAtEpoch: 221.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(4.518),
      rotationSpeed: (2 * Math.PI) / (108.43 * 3600),
      rotationAtEpoch: deg2rad(235.16), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xbbbbbb,
    },
    scene
  );

  const iapetus = new CelestialBody(
    {
      name: "Iapetus",
      parent: saturn,
      radius: 734,
      semiMajorAxis: 3_560_820,
      eccentricity: 0.0283,
      inclination: 7.489,
      meanAnomalyAtEpoch: 314.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(79.33),
      rotationSpeed: (2 * Math.PI) / (1903.87 * 3600),
      rotationAtEpoch: deg2rad(350.2), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x555555,
    },
    scene
  );

  const dione = new CelestialBody(
    {
      name: "Dione",
      parent: saturn,
      radius: 561,
      semiMajorAxis: 377_396,
      eccentricity: 0.002,
      inclination: 0.02,
      meanAnomalyAtEpoch: 144.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(2.737),
      rotationSpeed: (2 * Math.PI) / (65.69 * 3600),
      rotationAtEpoch: deg2rad(357.6), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xaaaaaa,
    },
    scene
  );

  const uranus = new TexturedCelestialBody(
    {
      name: "Uranus",
      parent: sun,
      radius: 25362,
      semiMajorAxis: 2_870_972_000,
      eccentricity: 0.047,
      inclination: 0.773,
      longitudeOfAscendingNode: 74.0,
      argumentOfPeriapsis: 96.5,
      meanAnomalyAtEpoch: 142.238,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(30_689),
      rotationSpeed: -(2 * Math.PI) / (17.24 * 3600),
      rotationAtEpoch: deg2rad(203.81), // W0 at J2000
      rotationEpochTime: J2000,
      axialTilt: 97.77,
      color: 0x4488ff,
      textureUrl: "/planets/uranus_2k.jpg",
    },
    scene
  );

  const titania = new CelestialBody(
    {
      name: "Titania",
      parent: uranus,
      radius: 788,
      semiMajorAxis: 435_910,
      eccentricity: 0.0011,
      inclination: 0.1,
      meanAnomalyAtEpoch: 231.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(8.706),
      rotationSpeed: (2 * Math.PI) / (208.94 * 3600),
      rotationAtEpoch: deg2rad(77.74), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x999999,
    },
    scene
  );

  const oberon = new CelestialBody(
    {
      name: "Oberon",
      parent: uranus,
      radius: 761,
      semiMajorAxis: 583_520,
      eccentricity: 0.0014,
      inclination: 0.1,
      meanAnomalyAtEpoch: 157.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(13.463),
      rotationSpeed: (2 * Math.PI) / (323.12 * 3600),
      rotationAtEpoch: deg2rad(6.77), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x777777,
    },
    scene
  );

  const umbriel = new CelestialBody(
    {
      name: "Umbriel",
      parent: uranus,
      radius: 584,
      semiMajorAxis: 266_300,
      eccentricity: 0.005,
      inclination: 0.36,
      meanAnomalyAtEpoch: 21.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(4.144),
      rotationSpeed: (2 * Math.PI) / (99.46 * 3600),
      rotationAtEpoch: deg2rad(108.05), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x555555,
    },
    scene
  );

  const ariel = new CelestialBody(
    {
      name: "Ariel",
      parent: uranus,
      radius: 578,
      semiMajorAxis: 191_020,
      eccentricity: 0.0012,
      inclination: 0.26,
      meanAnomalyAtEpoch: 313.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(2.52),
      rotationSpeed: (2 * Math.PI) / (60.49 * 3600),
      rotationAtEpoch: deg2rad(156.22), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xbbbbbb,
    },
    scene
  );

  const neptune = new TexturedCelestialBody(
    {
      name: "Neptune",
      parent: sun,
      radius: 24_764,
      semiMajorAxis: 4_498_396_441,
      eccentricity: 0.0086,
      inclination: 1.77,
      longitudeOfAscendingNode: 131.7,
      argumentOfPeriapsis: 273.2,
      meanAnomalyAtEpoch: 256.23,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(60_182),
      rotationSpeed: (2 * Math.PI) / (16.11 * 3600),
      rotationAtEpoch: deg2rad(249.978), // W0 at J2000 (IAU 2015)
      rotationEpochTime: J2000,
      axialTilt: 28.32,
      color: 0x4169ff,
      textureUrl: "/planets/neptune_2k.jpg",
    },
    scene
  );

  const triton = new CelestialBody(
    {
      name: "Triton",
      parent: neptune,
      radius: 1_353,
      semiMajorAxis: 354_759,
      eccentricity: 0,
      inclination: 156.834,
      meanAnomalyAtEpoch: 61.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: -meanMotion(5.877), // Retrograde
      rotationSpeed: -(2 * Math.PI) / (141.04 * 3600),
      rotationAtEpoch: deg2rad(296.53), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0xccddff,
    },
    scene
  );

  const proteus = new CelestialBody(
    {
      name: "Proteus",
      parent: neptune,
      radius: 210,
      semiMajorAxis: 117_646,
      eccentricity: 0.0004,
      inclination: 0.55,
      meanAnomalyAtEpoch: 199.0,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(1.122),
      rotationSpeed: (2 * Math.PI) / (26.93 * 3600),
      rotationAtEpoch: deg2rad(93.38), // W0 at J2000
      rotationEpochTime: J2000,
      color: 0x333333,
    },
    scene
  );

  const eris = new CelestialBody(
    {
      name: "Eris",
      parent: sun,
      radius: 1_163,
      semiMajorAxis: 10_152_000_000,
      eccentricity: 0.441,
      inclination: 44.04,
      longitudeOfAscendingNode: 151.43,
      argumentOfPeriapsis: 151.4,
      meanAnomalyAtEpoch: 204.9,
      meanAnomalyAtEpochTime: J2000,
      orbitSpeed: meanMotion(204_199),
      rotationSpeed: (2 * Math.PI) / (25.9 * 3600),
      rotationAtEpoch: 0, // No IAU data available
      rotationEpochTime: J2000,
      axialTilt: 3.1,
      color: 0xd3d3d3,
      emissive: 0x888888,
      emissiveIntensity: 0.1,
    },
    scene
  );

  return [
    sun,
    mercury,
    venus,
    earth,
    moon,
    mars,
    phobos,
    deimos,
    jupiter,
    io,
    europa,
    ganymede,
    callisto,
    saturn,
    titan,
    rhea,
    iapetus,
    dione,
    uranus,
    titania,
    oberon,
    umbriel,
    ariel,
    neptune,
    triton,
    proteus,
    eris,
  ];
}
