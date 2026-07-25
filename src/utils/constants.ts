// src/utils/constants.ts

// ─── ACT 1 — CURIOSITY ──────────────────────────────────────────────
// Warm, welcoming palette. Amber/gold tones, low contrast, inviting.
export const ACT1_PALETTE = {
    base: '#241407',
    glowLow: '#ff8a3d',
    glowHigh: '#ffe0ad',
    light: '#ff9d4d',
    fill: '#ffb27a',
    fog: '#0b0602',
    ringColor: '#5c3d22',
} as const;

export const ACT1_TUNING = {
    // Core
    coreRadius: 0.45,
    coreColor: '#ffb066',

    // Nested rings — real tubular thickness, not wireframe
    ringTubeRadialSegments: 24,
    ringTubeSegments: 128,

    // Outer wireframe lattice shell (Dyson-sphere framing)
    latticeRadius: 3.3,
    latticeColor: '#ffb066',
    latticeOpacity: 0.12,
    latticeSpinSpeed: 0.015,

    // Motion
    idleSpinSpeed: 0.05,
    pointerLerpSpeed: 0.045,
    pointerMaxAngle: 0.5,
    scaleLerpSpeed: 0.09,
    hoverScale: 1.06,
    clickPulseStrength: 1.0,
    clickPulseDecay: 0.91,
    fallLerpSpeed: 0.025, // heavier/slower than pointerLerpSpeed — a gravity pull, not a hover-follow

    interactionThreshold: 6, // clicks required to reach the singularity
} as const;

export const ACT1_LIGHTS = {
    count: 3,
    radius: 5.5,
    height: 1.4,
    speed: 0.12,
    intensity: 14,
    fillIntensity: 0.35,
} as const;

// ─── ACT 1 — VOLUMETRIC STARFIELD ───────────────────────────────────
// Deep-space dust, now suctioned toward the black hole rather than just
// drifting. No disc/spiral math — pure volume fill at spawn/respawn.
export const ACT1_GALAXY = {
    starCount: 5000,
    foregroundCount: 300,

    // Main field: z is always strongly negative — never near the camera
    depthNear: -6,
    depthFar: -42,
    fieldRadiusNear: 5, // xy spread at the near edge of the field
    fieldRadiusFar: 32, // xy spread at the far edge of the field

    // Sparse foreground motes, allowed to drift near/past the centerpiece
    foregroundRadius: 8,
    foregroundZNear: 9,
    foregroundZFar: -6,

    colorDeepBlue: '#2a3d8f',
    colorPurple: '#6a4fc9',
    colorGold: '#e8c07d',
    goldChance: 0.05,

    // Gravitational suction toward BLACK_HOLE_POS (see BlackHole.tsx)
    suctionSpeed: 1.1,          // base inward speed (units/sec) at the spawn boundary
    suctionAcceleration: 2.4,   // extra speed multiplier as a particle nears the black hole
    suctionSwirl: 2.2,          // tangential/orbital speed contribution near the black hole
    flareBoost: 5.5,            // point-size multiplier at peak flare
    flareDecay: 0.9,            // per-frame flare decay (same convention as clickPulseDecay above)

    size: 0.55,
    foregroundSize: 0.22,
    maxPixelSize: 6.5,
} as const;

// ─── ACT 1 — CURIOSITY QUOTES ───────────────────────────────────────
// One reveals per click on the centerpiece. Original text, written for this piece.
export const ACT1_QUOTES: readonly string[] = [
    'Something in you already knew to reach for this.',
    'Curiosity is memory, pretending it forgot.',
    'You keep touching it as if it might answer back.',
    'Every question you ask was once an answer you lost.',
    'The shape only reveals itself to those who stay.',
    'You have always been the one exploring this.',
] as const;

// ─── ACT 2 — UNCERTAINTY ─────────────────────────────────────────────
// Cold palette for the ambient field, warm gold for beacons so they
// draw the eye naturally against the blue-white starfield.
export const ACT2_PALETTE = {
    starColor: '#9fc9e8',
    meteorHead: '#dff4ff',
    meteorTail: '#3d6a9e',
    beaconCore: '#f5d99a',     // warm gold — stands out against cold blue
    beaconHalo: '#e8c06d',     // slightly deeper gold for the soft outer glow
} as const;

export const ACT2_TUNING = {
    interactionThreshold: 6,   // total beacon clicks to complete the act
    climaxStartClick: 4,       // clicks 4-6 = the poetic climax

    // Ambient starfield
    starCount: 4200,
    starFieldRadius: 46,       // shell radius band starts at ~55% of this
    starMinOpacity: 0.15,      // dims toward isolation but never fully vanishes
    starMaxPixelSize: 5.5,     // hard clamp — the Act 1 lesson, applied again
    starTwinkleSpeed: 1.8,     // base sine-wave speed for ambient twinkle
    starTwinkleDepth: 0.35,    // 0 = steady, 1 = full on/off

    // Meteors — aggressive baseline so the void feels actively vast
    meteorPoolSize: 24,
    meteorBaseSpeed: 1.2,        // +20% (was 1.0)
    meteorMaxSpeed: 3.4,         // +20% (was 2.8)
    meteorBaseSpawnChance: 1.4,  // +20% (was 1.2)
    meteorMaxSpawnChance: 2.9,   // +20% (was 2.4)
    meteorClimaxSpawnChance: 0.18, // sparse during climax
    meteorClimaxSpeed: 4.8,      // violent +20% (was 4.0)
    meteorSpawnRadius: 26,
    meteorLength: 3.2,
    meteorWidth: 0.05,

    // Beacon stars
    beaconHitRadius: 1.1,      // generous invisible hit target
    beaconPulseSpeed: 0.9,     // slower, more deliberate pulse than ambient twinkle
    beaconCoreSize: 0.15,      // slightly larger than ambient stars
    beaconHaloSize: 0.6,       // soft outer glow ring
    beaconHaloOpacity: 0.12,   // subtle — draws the eye, not a spotlight

    // Climax glitch
    glitchShakeStrength: 0.12,
} as const;

// Fixed, art-directed placement rather than fully random scatter — one more
// beacon than the click threshold, so the user has room to choose which to
// skip rather than being forced to find every single one.
export const ACT2_BEACON_POSITIONS: readonly [number, number, number][] = [
    [-9, 4, -20],
    [11, -3, -24],
    [-6, -7, -16],
    [8, 7, -22],
    [1, 9, -27],
    [-12, -1, -19],
    [5, -8, -25],
] as const;

export const ACT2_QUOTES: readonly string[] = [
    'The distance here has no edges.',
    'You are not sure this is the sky you remember.',
    'Something out here keeps count.',
] as const;

// Poetic climax — refined, psychological, never shouts.
export const ACT2_CLIMAX_QUOTES: readonly string[] = [
    'The tether is fraying.',
    'Familiarity is a construct.',
    'Let go.',
] as const;

// ─── ACT 3 — ACCEPTANCE ──────────────────────────────────────────────
// Warm surrender. Deep amber troughs rising to near-white crests.
export const ACT3_PALETTE = {
    base: '#000103',   // absolute deep midnight oceanic blue/black
    teal: '#00ffd5',   // bioluminescent teal
    white: '#ffffff',  // glossy highlights
    cursor: '#b5ffff', // cyan/white ethereal glow
    fog: '#000000',    // true pitch black horizon fog
    fill: '#061730',   // hemisphere ambient
    moonCore: '#fffae6', // crisp warm white/pale-gold
    moonGlow: '#d4af37', // soft gold glow
} as const;

export const ACT3_TUNING = {
    oceanY: -3.0,
    oceanSize: 5000,
    oceanSegments: 300,

    rippleSpeed: 1.4,    // world units / second, expansion rate — slow, majestic
    rippleDecay: 0.12,   // exponential fade rate
    ripplePoolSize: 4,   // matches interactionThreshold — one ripple slot per click

    cursorGlowRadius: 0.42, // NDC-space radius (-1..1), soft screen-space glow

    fogNear: 10,
    fogFar: 42,
    hemisphereIntensity: 0.35,

    interactionThreshold: 4,
    continuePromptDelay: 2400, // ms held after the final quote
} as const;

export const ACT3_QUOTES: readonly string[] = [
    'You do not have to hold on anymore.',
    'Everything you were looking for was already here.',
    'The distance closes the moment you stop counting it.',
    'Rest now. You made it.',
] as const;

// ─── ENDING ──────────────────────────────────────────────────────────
export const ENDING_TUNING = {
    bgFadeSpeed: 0.15,           // lerp factor per second, toward bgTargetColor
    bgTargetColor: '#000000',
    textHoldBeforeButtons: 3200, // ms after the thank-you text before buttons appear
} as const;