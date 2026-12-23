import { soundEngine } from './audio.ts';
import { LEVEL_REWARD_COINS, LEVEL_TARGETS_METERS } from './stages.ts';
import type {
  GameOverReason,
  HudSnapshot,
  StageSpec,
  VehicleSpec,
} from '../types/game.ts';

export const PIXELS_PER_METER = 12;

interface CoinItem {
  x: number;
  y: number;
  value: number;
  collected: boolean;
}

interface FuelCan {
  x: number;
  y: number;
  collected: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rect?: boolean;
}

interface Callout {
  text: string;
  sub: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ControlInput {
  gas: boolean;
  brake: boolean;
  boost: boolean;
  tilt: number; // -1 (nose up / backflip) to +1 (nose down / frontflip)
}

interface WheelState {
  mountX: number;
  mountY: number;
  worldX: number;
  worldY: number;
  compression: number;
  rotation: number;
  grounded: boolean;
}

export class HillClimbEngine {
  private stage: StageSpec;
  private vehicle: VehicleSpec;
  private bestDistance = 0;
  private level = 1;
  private targetDistance = 120;

  // Vehicle rigid body
  private x = 120;
  private y = 260;
  private vx = 0;
  private vy = 0;
  private angle = 0;
  private omega = 0;

  // Wheels
  private rearWheel: WheelState;
  private frontWheel: WheelState;

  // Driver head spring bob
  private headX = 120;
  private headY = 230;
  private headOffsetX = 0;
  private headOffsetY = 0;
  private headVelX = 0;
  private headVelY = 0;

  // Resources & scoring
  private fuel = 100;
  private boost = 100;
  private coinsThisRun = 0;
  private flips = 0;
  private distance = 0;
  private bestAirTime = 0;
  private currentAirTime = 0;
  private airAngleAccum = 0;
  private flipGroundedGrace = 0;
  private wasAirborne = false;
  private brakeRamp = 0;
  private stoppedBrakeTimer = 0;
  private emptyFuelTimer = 0;
  private neckHitTimer = 0;
  private gameOverReason: GameOverReason = null;
  private activeCalloutText: string | null = null;
  private calloutBannerTimer = 0;

  // World generation
  private generatedUpToX = 0;
  private nextFuelX = 0;
  private coins: CoinItem[] = [];
  private fuelCans: FuelCan[] = [];
  private particles: Particle[] = [];
  private callouts: Callout[] = [];
  private stars: Array<{ x: number; y: number; r: number; a: number }> = [];

  // Camera
  private camX = 120;
  private camY = 260;
  private camZoom = 1.0;

  // State flags
  private elapsed = 0;
  private isDark = true;
  private rpm = 0.16;
  private lastGas = false;
  private lastBrake = false;
  private lastBoost = false;
  private isNewRecord = false;
  private isDemoMode = true;

  private terrainProps = new Map<number, { kind: number; scale: number }>();

  constructor(stage: StageSpec, vehicle: VehicleSpec, bestDistance = 0, level = 1) {
    this.stage = stage;
    this.vehicle = vehicle;
    this.bestDistance = bestDistance;
    this.level = level;
    this.targetDistance = LEVEL_TARGETS_METERS[level] ?? 0;

    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: (i * 197.3) % 1000,
        y: (i * 113.7) % 1000,
        r: (i % 3 === 0 ? 1.8 : 1.0) + (i % 5) * 0.15,
        a: 0.35 + ((i * 29) % 60) / 100,
      });
    }

    this.rearWheel = this.createWheel(-vehicle.wheelBase * 0.5, vehicle.chassisHeight * 0.38);
    this.frontWheel = this.createWheel(vehicle.wheelBase * 0.5, vehicle.chassisHeight * 0.38);
    this.reset(stage, vehicle, bestDistance, level, true);
  }

  private createWheel(mountX: number, mountY: number): WheelState {
    return {
      mountX,
      mountY,
      worldX: 0,
      worldY: 0,
      compression: 0,
      rotation: 0,
      grounded: false,
    };
  }

  setTheme(isDark: boolean) {
    this.isDark = isDark;
  }

  reset(
    stage: StageSpec,
    vehicle: VehicleSpec,
    bestDistance: number,
    level: number,
    demoMode = false
  ) {
    this.stage = stage;
    this.vehicle = vehicle;
    this.bestDistance = bestDistance;
    this.level = level;
    this.targetDistance = LEVEL_TARGETS_METERS[level] ?? 0;
    this.isDemoMode = demoMode;

    this.x = 120;
    const startGround = this.getTerrainY(this.x);
    this.y = startGround - vehicle.wheelRadius - vehicle.restLength - vehicle.chassisHeight * 0.25;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.omega = 0;

    this.rearWheel = this.createWheel(-vehicle.wheelBase * 0.5, vehicle.chassisHeight * 0.38);
    this.frontWheel = this.createWheel(vehicle.wheelBase * 0.5, vehicle.chassisHeight * 0.38);
    this.syncWheelPositions();

    this.headOffsetX = 0;
    this.headOffsetY = 0;
    this.headVelX = 0;
    this.headVelY = 0;
    this.headX = this.x + vehicle.driverOffsetX;
    this.headY = this.y + vehicle.driverOffsetY;

    this.fuel = vehicle.fuelCapacity;
    this.boost = 100;
    this.coinsThisRun = 0;
    this.flips = 0;
    this.distance = 0;
    this.bestAirTime = 0;
    this.currentAirTime = 0;
    this.airAngleAccum = 0;
    this.flipGroundedGrace = 0;
    this.wasAirborne = false;
    this.brakeRamp = 0;
    this.stoppedBrakeTimer = 0;
    this.emptyFuelTimer = 0;
    this.neckHitTimer = 0;
    this.gameOverReason = null;
    this.activeCalloutText = null;
    this.calloutBannerTimer = 0;
    this.isNewRecord = false;
    this.rpm = 0.16;

    this.coins = [];
    this.fuelCans = [];
    this.particles = [];
    this.callouts = [];
    this.terrainProps.clear();

    this.generatedUpToX = 250;
    this.nextFuelX = this.x + stage.fuelSpacingMeters * PIXELS_PER_METER * 1.0;
    this.ensureWorldGenerated(this.x + 2800);

    this.camX = this.x + 135;
    this.camY = this.y - 35;
    this.camZoom = 1.0;
  }

  getTerrainY(worldX: number): number {
    if (worldX < 200) return 380;

    const dist = worldX - 200;
    const ramp = Math.min(1.0, dist / 820);
    const difficulty = 1 + Math.min(1.6, (dist / 16000) * this.stage.hillRamp);
    const levelFactor =
      this.level > 0 ? 0.88 + Math.min(20, this.level) * 0.046 : 1.08;
    const s = this.stage.roughness;
    const a = this.stage.amplitude * ramp * difficulty * levelFactor;
    const id = this.stage.id;

    let h = 0;
    switch (id) {
      case 'desert':
        // Sweeping wind-carved dunes with steeper leeward faces
        h =
          (Math.sin(dist * 0.004 * s) + 0.3 * Math.sin(dist * 0.008 * s + 0.6)) * a * 0.66 +
          Math.pow(Math.abs(Math.sin(dist * 0.0022 * s)), 1.4) * a * 0.38;
        break;
      case 'arctic':
        // Slick long rollers punctuated by sharp ice humps
        h =
          Math.sin(dist * 0.0038 * s) * a * 0.56 +
          Math.pow(Math.max(0, Math.sin(dist * 0.011 * s + 0.9)), 2.2) * a * 0.48 +
          Math.cos(dist * 0.0019 * s) * a * 0.24;
        break;
      case 'moon':
        // Wide deep low-gravity craters
        h =
          Math.cos(dist * 0.0035 * s) * a * 0.45 +
          (1 - Math.pow(Math.abs(Math.sin(dist * 0.006 * s)), 0.7)) * -a * 0.52 +
          Math.sin(dist * 0.016 * s) * a * 0.14;
        break;
      case 'candy':
        // Bouncy rounded gumdrop mounds
        h =
          Math.abs(Math.sin(dist * 0.0048 * s)) * a * 0.86 +
          Math.sin(dist * 0.0021 * s) * a * 0.26;
        break;
      case 'volcano':
        // Sharp jagged volcanic peaks & deep fissures
        h =
          (1 - Math.abs(Math.sin(dist * 0.0052 * s))) * a * 0.78 +
          (1 - Math.abs(Math.sin(dist * 0.013 * s + 1.1))) * a * 0.34 -
          a * 0.25;
        break;
      case 'synthwave':
        // Symmetrical sweeping arcade highway waves
        h =
          Math.sin(dist * 0.0042 * s) * a * 0.76 +
          Math.sin(dist * 0.0084 * s) * a * 0.22;
        break;
      case 'bamboo': {
        // Terraced stepped hillside ledges smoothed for wheels
        const wave = dist * 0.0024 * s;
        h = (Math.floor(wave) + Math.tanh((wave % 1 - 0.5) * 6) * 0.5 + 0.5) * a * 0.32 +
            Math.sin(dist * 0.0062 * s) * a * 0.42;
        return 380 - h - dist * 0.014;
      }
      case 'beach':
        // Breezy coastal tide swells + sandy crests
        h =
          Math.sin(dist * 0.0056 * s) * a * 0.5 +
          Math.sin(dist * 0.014 * s + 0.4) * a * 0.22 +
          Math.cos(dist * 0.0022 * s) * a * 0.36;
        break;
      case 'autumn':
        // Rhythmic uneven mogul forest trail
        h =
          Math.sin(dist * 0.0048 * s) * a * 0.52 +
          Math.sin(dist * 0.0155 * s + 1.7) * a * 0.26 +
          Math.cos(dist * 0.0028 * s) * a * 0.28;
        break;
      case 'mars':
        // Dramatic flat-topped mesa plateaus and canyon drops
        h =
          Math.tanh(Math.sin(dist * 0.0036 * s) * 3.1) * a * 0.68 +
          Math.sin(dist * 0.011 * s + 0.8) * a * 0.22;
        break;
      case 'clouds':
        // Big pillowy billow launches
        h =
          Math.pow(Math.max(0, Math.sin(dist * 0.0042 * s)), 0.72) * a * 0.92 +
          Math.sin(dist * 0.009 * s + 1.9) * a * 0.2;
        break;
      case 'crystal':
        // Faceted angular crystal ridges
        h =
          Math.abs(((dist * 0.0026 * s) % 2) - 1) * a * 0.9 +
          Math.sin(dist * 0.014 * s + 0.5) * a * 0.24 -
          a * 0.3;
        break;
      case 'jungle':
        // Steep temple dips & dense vine crests
        h =
          Math.sin(dist * 0.005 * s) * a * 0.58 +
          Math.tanh(Math.sin(dist * 0.0105 * s + 1.4) * 2.2) * a * 0.32 +
          Math.sin(dist * 0.022 * s) * a * 0.12;
        break;
      case 'sunset':
        // Long smooth fast coastal highway swells
        h =
          Math.sin(dist * 0.003 * s) * a * 0.74 +
          Math.cos(dist * 0.0064 * s + 0.7) * a * 0.26;
        break;
      case 'haunted':
        // Lopsided eerie climbs with sudden steep drops
        h =
          (Math.sin(dist * 0.0046 * s) - 0.35 * Math.sin(dist * 0.0092 * s)) * a * 0.76 +
          Math.cos(dist * 0.0021 * s) * a * 0.28;
        break;
      case 'toybox': {
        // Playful blocky ramp plateaus
        const raw = Math.sin(dist * 0.0044 * s);
        h = Math.tanh(raw * 3.8) * a * 0.65 + Math.sin(dist * 0.012 * s) * a * 0.16;
        break;
      }
      case 'galaxy':
        // Giant cosmic wave arcs
        h =
          Math.sin(dist * 0.0033 * s) * a * 0.78 +
          Math.sin(dist * 0.0085 * s + 2.0) * a * 0.32 +
          Math.cos(dist * 0.0017 * s) * a * 0.26;
        break;
      case 'countryside':
      default:
        // Classic rolling green hills
        h =
          Math.sin(dist * 0.0044 * s) * a * 0.62 +
          Math.sin(dist * 0.0098 * s + 1.3) * a * 0.34 +
          Math.sin(dist * 0.02 * s + 2.7) * a * 0.14 * Math.min(1, dist / 2400) +
          Math.cos(dist * 0.0018 * s) * a * 0.22;
        break;
    }

    return 380 - h - dist * (0.014 + Math.min(0.012, (this.level || 0) * 0.0005));
  }

  private getTerrainSlope(worldX: number): number {
    const eps = 4;
    return (this.getTerrainY(worldX + eps) - this.getTerrainY(worldX - eps)) / (eps * 2);
  }

  private getTerrainNormalAndTangent(worldX: number) {
    const slope = this.getTerrainSlope(worldX);
    const len = Math.hypot(1, slope);
    return {
      tx: 1 / len,
      ty: slope / len,
      nx: slope / len,
      ny: -1 / len,
    };
  }

  private ensureWorldGenerated(targetX: number) {
    while (this.generatedUpToX < targetX) {
      const startX = this.generatedUpToX;
      const count = 6;
      const spacing = 46;
      const baseValue = this.pickCoinValue(startX);
      for (let i = 0; i < count; i++) {
        const cx = startX + i * spacing;
        const gy = this.getTerrainY(cx);
        const arcLift = Math.sin((i / (count - 1)) * Math.PI) * 18;
        this.coins.push({
          x: cx,
          y: gy - 32 - arcLift,
          value: baseValue,
          collected: false,
        });
      }

      this.generatedUpToX += 380 + ((Math.floor(startX) * 37) % 130);

      if (this.generatedUpToX >= this.nextFuelX) {
        const fx = this.nextFuelX;
        const fy = this.getTerrainY(fx) - 24;
        this.fuelCans.push({ x: fx, y: fy, collected: false });
        const spacingMeters = this.stage.fuelSpacingMeters + Math.min(26, (fx / 18000) * 26);
        this.nextFuelX += spacingMeters * PIXELS_PER_METER;
      }
    }

    const cullX = this.x - 1400;
    if (this.coins.length > 180) {
      this.coins = this.coins.filter((c) => c.x > cullX && !c.collected);
    }
    if (this.fuelCans.length > 24) {
      this.fuelCans = this.fuelCans.filter((f) => f.x > cullX && !f.collected);
    }
  }

  private pickCoinValue(_worldX: number): number {
    // Fixed coin value of 1 across all maps and distances
    return 1;
  }

  private syncWheelPositions() {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const dx = -sin;
    const dy = cos;
    const r = this.vehicle.wheelRadius;

    [this.rearWheel, this.frontWheel].forEach((wheel) => {
      const mountWorldX = this.x + wheel.mountX * cos - wheel.mountY * sin;
      const mountWorldY = this.y + wheel.mountX * sin + wheel.mountY * cos;
      const ext = Math.max(4, this.vehicle.restLength - wheel.compression);
      wheel.worldX = mountWorldX + dx * ext;
      wheel.worldY = mountWorldY + dy * ext;
      const wGround = this.getTerrainY(wheel.worldX);
      if (wheel.worldY + r > wGround) {
        wheel.worldY = wGround - r;
      }
    });
  }

  private normalizeAngle(a: number): number {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  step(rawDt: number, input: ControlInput): HudSnapshot {
    const dt = Math.min(rawDt, 0.04);
    this.elapsed += dt;

    if (this.isDemoMode) {
      const ground = this.getTerrainY(this.x);
      this.y =
        ground -
        this.vehicle.wheelRadius -
        this.vehicle.restLength -
        this.vehicle.chassisHeight * 0.25 +
        Math.sin(this.elapsed * 3.4) * 2.2;
      this.angle = Math.atan(this.getTerrainSlope(this.x)) * 0.85;
      this.syncWheelPositions();
      this.rearWheel.grounded = true;
      this.frontWheel.grounded = true;
      this.camX = this.x + 150;
      this.camY = this.y - 45;
      this.camZoom = 1.04;
      return this.getHudSnapshot();
    }

    if (this.gameOverReason) {
      this.updateParticles(dt);
      this.updateCallouts(dt);
      soundEngine.updateEngine(0.05, false, false, false);
      return this.getHudSnapshot();
    }

    const subSteps = 3;
    const sdt = dt / subSteps;
    const hasFuel = this.fuel > 0;
    const activeGas = hasFuel && input.gas;
    const activeBrake = hasFuel && input.brake;
    const activeBoost = hasFuel && input.boost && this.boost > 2;

    this.lastGas = activeGas;
    this.lastBrake = activeBrake;
    this.lastBoost = activeBoost;

    if (activeBrake) {
      // Smoothly ramp brake pressure over ~0.22s so braking never feels instantaneous
      this.brakeRamp = Math.min(1, Math.max(0.22, this.brakeRamp + dt * 3.6));
      if (Math.abs(this.vx) < 28) {
        this.stoppedBrakeTimer += dt;
      } else {
        this.stoppedBrakeTimer = 0;
      }
    } else {
      this.brakeRamp = Math.max(0, this.brakeRamp - dt * 5.0);
      this.stoppedBrakeTimer = 0;
    }

    if (hasFuel) {
      const throttleMult = activeGas ? 1.25 : activeBrake ? 0.9 : 0.55;
      const boostMult = activeBoost ? 1.4 : 0;
      this.fuel = Math.max(
        0,
        this.fuel - this.vehicle.fuelDrainRate * (throttleMult + boostMult) * dt
      );
    }

    if (activeBoost) {
      this.boost = Math.max(0, this.boost - 32 * dt);
    } else {
      this.boost = Math.min(100, this.boost + 18 * dt);
    }

    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const fx = cos;
    const fy = sin;
    const mass = this.vehicle.mass;
    const inertia = mass * 1650;

    for (let s = 0; s < subSteps; s++) {
      let forceX = 0;
      let forceY = this.stage.gravity * mass;
      let torque = 0;

      const c = Math.cos(this.angle);
      const sn = Math.sin(this.angle);
      const downX = -sn;
      const downY = c;

      const wheels = [this.rearWheel, this.frontWheel];
      let groundedCount = 0;

      for (let wi = 0; wi < wheels.length; wi++) {
        const w = wheels[wi];
        const mountWorldX = this.x + w.mountX * c - w.mountY * sn;
        const mountWorldY = this.y + w.mountX * sn + w.mountY * c;

        const maxWorldX = mountWorldX + downX * this.vehicle.restLength;
        const maxWorldY = mountWorldY + downY * this.vehicle.restLength;

        const groundY = this.getTerrainY(maxWorldX);
        const { nx, ny, tx, ty } = this.getTerrainNormalAndTangent(maxWorldX);

        const bottomY = maxWorldY + this.vehicle.wheelRadius;
        const pen = bottomY - groundY;

        if (pen > -4) {
          // Generous contact envelope so climbing steep crests stays snappy!
          const activePen = Math.max(0, pen);
          w.grounded = true;
          groundedCount++;

          const comp = Math.min(activePen, this.vehicle.restLength + 20);
          w.compression = comp;

          const ext = Math.max(4, this.vehicle.restLength - comp);
          w.worldX = mountWorldX + downX * ext;
          w.worldY = mountWorldY + downY * ext;

          const rx = w.worldX - this.x;
          const ry = w.worldY - this.y;

          const velX = this.vx - this.omega * ry;
          const velY = this.vy + this.omega * rx;
          const vn = velX * nx + velY * ny;
          const vt = velX * tx + velY * ty;

          const springForce = comp * this.vehicle.springK * mass;
          const dampForce = -vn * this.vehicle.damping * mass;
          const fn = Math.max(0, springForce + dampForce);

          forceX += nx * fn;
          forceY += ny * fn;
          torque += (rx * (ny * fn) - ry * (nx * fn)) * 0.34;

          const grip = Math.max(0.7, this.stage.grip);
          let driveForce = 0;

          if (activeGas) {
            const speedFactor = Math.max(0.18, 1 - Math.abs(vt) / this.vehicle.maxSpeed);
            const wheelShare = wi === 0 ? 0.58 : 0.42;
            driveForce = this.vehicle.engineTorque * wheelShare * grip * speedFactor;
            if (wi === 0) torque -= this.vehicle.engineTorque * 0.08 * c;
          } else if (activeBrake) {
            if (vt > 12) {
              // Progressive wheel-split braking (never slams past zero into sudden reverse)
              const brakeShare = wi === 1 ? 0.56 : 0.44;
              const maxBrake = this.vehicle.engineTorque * 0.62 * grip * this.brakeRamp * brakeShare;
              const proportional = vt * 2.2 * mass * brakeShare;
              driveForce = -Math.min(maxBrake, proportional);
              if (wi === 1) torque += this.vehicle.engineTorque * 0.025 * c * this.brakeRamp;
            } else if (this.stoppedBrakeTimer < 0.5) {
              // Hold vehicle cleanly at rest before reverse engages
              driveForce = -vt * 3.6 * grip;
            } else {
              // Controlled, capped gentle reverse only after holding brake while stopped
              const revShare = wi === 0 ? 0.55 : 0.45;
              const revSpeedFactor = Math.max(0, 1 - Math.abs(Math.min(0, vt)) / 145);
              driveForce = -this.vehicle.engineTorque * 0.34 * revShare * grip * revSpeedFactor;
            }
          } else {
            driveForce = -vt * 0.85 * grip;
          }

          const maxFriction = fn * 1.18 * grip + 260 * grip;
          driveForce = Math.max(-maxFriction, Math.min(maxFriction, driveForce));

          forceX += tx * driveForce;
          forceY += ty * driveForce;
          w.rotation += (vt / this.vehicle.wheelRadius) * sdt;
        } else {
          w.grounded = false;
          w.compression *= Math.pow(0.08, sdt);
          w.worldX = maxWorldX;
          w.worldY = maxWorldY;
          if (activeGas) w.rotation += 17 * sdt;
          else if (activeBrake) w.rotation -= 13 * sdt;
          else w.rotation += (this.vx / this.vehicle.wheelRadius) * 0.35 * sdt;
        }
      }

      if (activeBoost) {
        const bf = this.vehicle.boostForce * mass;
        forceX += c * bf;
        forceY += sn * bf;
      }

      // Responsive pitch / flip torque from both Gas/Brake and Tilt keys/wrist
      const airTorque = this.vehicle.airTorque * inertia;
      if (Math.abs(input.tilt) > 0.12) {
        torque += input.tilt * airTorque * (groundedCount === 0 ? 1.2 : groundedCount === 1 ? 0.65 : 0.35);
      }

      if (groundedCount === 0) {
        if (activeGas) torque -= airTorque * 1.18;
        else if (activeBrake) torque += airTorque * 1.18;
        this.currentAirTime += sdt;
        this.wasAirborne = true;
      } else {
        // One-wheel crest launch pop helps initiate crisp flips right off jumps
        if (groundedCount === 1) {
          if (activeGas) torque -= airTorque * 0.38;
          else if (activeBrake) torque += airTorque * 0.38;
        }
        if (this.wasAirborne && this.currentAirTime > 0.25) {
          this.handleLanding();
        }
        this.wasAirborne = false;
        this.currentAirTime = 0;
      }

      forceX -= this.vx * 0.28 * mass;
      forceY -= this.vy * 0.13 * mass;

      this.vx += (forceX / mass) * sdt;
      this.vy += (forceY / mass) * sdt;
      this.omega += (torque / inertia) * sdt;

      this.omega = Math.max(-10.8, Math.min(10.8, this.omega));
      this.omega *= Math.pow(groundedCount > 0 ? 0.24 : 0.95, sdt);

      const prevAngle = this.angle;
      this.x += this.vx * sdt;
      this.y += this.vy * sdt;
      this.angle += this.omega * sdt;

      // Track flips using actual angle delta inside the substep so touchdown never wipes a completed flip
      const angleDelta = this.angle - prevAngle;
      const absNormAngle = Math.abs(this.normalizeAngle(this.angle));
      const inFlipWindow =
        groundedCount === 0 ||
        absNormAngle > 0.85 ||
        (groundedCount === 1 && (absNormAngle > 0.48 || Math.abs(this.airAngleAccum) > 0.22));

      if (inFlipWindow) {
        this.flipGroundedGrace = 0;
        this.airAngleAccum += angleDelta;
      } else if (groundedCount === 2 && absNormAngle < 0.72) {
        // Catch flips that complete right as both wheels settle upright
        if (Math.abs(this.airAngleAccum) >= Math.PI * 1.52) {
          this.awardFlip(this.airAngleAccum < 0);
          this.airAngleAccum = 0;
          this.flipGroundedGrace = 0;
        } else {
          this.flipGroundedGrace += sdt;
          if (this.flipGroundedGrace >= 0.22) {
            this.airAngleAccum = 0;
          }
        }
      }

      // Immediately award full mid-air flips (supports rapid multi-flips too!)
      while (Math.abs(this.airAngleAccum) >= Math.PI * 1.72) {
        const isBackflip = this.airAngleAccum < 0;
        this.airAngleAccum += isBackflip ? Math.PI * 2 : -Math.PI * 2;
        this.awardFlip(isBackflip);
      }

      if (this.x < 45) {
        this.x = 45;
        if (this.vx < 0) this.vx = 0;
      }

      // Hard ground-clamp chassis AND wheels so tyres never sink below terrain
      const nc = Math.cos(this.angle);
      const ns = Math.sin(this.angle);
      const ndx = -ns;
      const ndy = nc;
      const r = this.vehicle.wheelRadius;
      let maxExcess = 0;

      for (let wi = 0; wi < wheels.length; wi++) {
        const w = wheels[wi];
        const mX = this.x + w.mountX * nc - w.mountY * ns;
        const mY = this.y + w.mountX * ns + w.mountY * nc;
        const ext = Math.max(4, this.vehicle.restLength - w.compression);
        const wx = mX + ndx * ext;
        const wy = mY + ndy * ext;
        const wg = this.getTerrainY(wx);
        const excess = wy + r - wg;
        if (excess > 0) {
          if (ext <= 6.5 && excess > maxExcess) {
            maxExcess = excess;
          }
          w.compression = Math.min(this.vehicle.restLength - 4, w.compression + excess);
        }
      }

      if (maxExcess > 0) {
        this.y -= maxExcess;
        if (this.vy > 0) this.vy *= -0.08;
      }

      const centerGroundY = this.getTerrainY(this.x);
      const minChassisY = centerGroundY - Math.max(r + 4, this.vehicle.chassisHeight * 0.55 + 8);
      if (this.y > minChassisY && Math.abs(this.normalizeAngle(this.angle)) < 1.2) {
        this.y = minChassisY;
        if (this.vy > 0) this.vy *= -0.1;
      }

      // Final exact sync so rendered wheel bottoms sit cleanly on terrain
      this.syncWheelPositions();
    }

    // Flips are awarded directly inside the physics substep loop via awardFlip()

    // Driver head bob
    const headBaseX = this.x + this.vehicle.driverOffsetX * cos - this.vehicle.driverOffsetY * sin;
    const headBaseY = this.y + this.vehicle.driverOffsetX * sin + this.vehicle.driverOffsetY * cos;
    const targetHeadAccelX = -this.vx * 0.015;
    const targetHeadAccelY = -this.vy * 0.012;
    this.headVelX += ((targetHeadAccelX - this.headOffsetX) * 85 - this.headVelX * 9) * dt;
    this.headVelY += ((targetHeadAccelY - this.headOffsetY) * 85 - this.headVelY * 9) * dt;
    this.headOffsetX = Math.max(-8, Math.min(8, this.headOffsetX + this.headVelX * dt));
    this.headOffsetY = Math.max(-8, Math.min(8, this.headOffsetY + this.headVelY * dt));
    this.headX = headBaseX + this.headOffsetX;
    this.headY = headBaseY + this.headVelY;

    // Driver neck crash check
    const headGroundY = this.getTerrainY(this.headX);
    const normAng = Math.abs(this.normalizeAngle(this.angle));
    if (normAng > 1.3 && this.headY + this.vehicle.headRadius * 0.72 > headGroundY) {
      this.neckHitTimer += dt;
      if (this.neckHitTimer > 0.08) {
        this.gameOverReason = 'DRIVER_DOWN';
        soundEngine.playCrash();
        this.spawnBurst(this.headX, this.headY, '#EF4444', 18);
      }
    } else {
      this.neckHitTimer = 0;
    }

    // Out of fuel
    if (this.fuel <= 0) {
      this.emptyFuelTimer += Math.abs(this.vx) < 28 ? dt : dt * 0.25;
      if (this.emptyFuelTimer > 2.2) {
        this.gameOverReason = 'OUT_OF_FUEL';
        soundEngine.stopEngine();
      }
    } else {
      this.emptyFuelTimer = 0;
    }

    // Distance & Level Clear goal check
    const curMeters = Math.max(0, Math.floor((this.x - 120) / PIXELS_PER_METER));
    if (curMeters > this.distance) {
      this.distance = curMeters;
      if (this.distance > this.bestDistance && this.bestDistance > 0 && !this.isNewRecord) {
        this.isNewRecord = true;
        this.spawnCallout('NEW RECORD!', `${this.distance}m`, '#10B981');
      }
      if (this.targetDistance > 0 && this.distance >= this.targetDistance) {
        const reward = LEVEL_REWARD_COINS[this.level] ?? 500;
        this.coinsThisRun += reward;
        this.gameOverReason = 'LEVEL_CLEAR';
        this.spawnCallout(`LEVEL ${this.level} CLEAR!`, `+${reward} coins`, '#10B981');
        this.spawnConfetti(this.x, this.y - 40, 48);
        soundEngine.playLevelClear();
      }
    }

    this.ensureWorldGenerated(this.x + 2600);
    this.checkPickups();
    this.emitDriveParticles(activeGas, activeBoost, fx, fy);
    this.updateParticles(dt);
    this.updateCallouts(dt);

    if (this.calloutBannerTimer > 0) {
      this.calloutBannerTimer = Math.max(0, this.calloutBannerTimer - dt);
      if (this.calloutBannerTimer === 0) this.activeCalloutText = null;
    }

    const speedRatio = Math.abs(this.vx) / this.vehicle.maxSpeed;
    const targetRpm = Math.min(1.25, 0.16 + speedRatio * 0.85 + (activeGas ? 0.25 : 0) + (activeBoost ? 0.2 : 0));
    this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 7);
    const lowFuel = this.fuel > 0 && this.fuel / Math.max(1, this.vehicle.fuelCapacity) < 0.22;
    soundEngine.updateEngine(this.rpm, activeGas, activeBoost, lowFuel);

    const speed = Math.hypot(this.vx, this.vy);
    const lookAheadX = Math.max(95, Math.min(200, 110 + this.vx * 0.25));
    const targetCamX = this.x + lookAheadX;
    // Frame car slightly higher so bottom pedals never cover the vehicle
    const targetCamY = this.y - 12 + Math.max(-55, Math.min(45, this.vy * 0.06));
    const targetZoom = Math.max(0.78, Math.min(1.04, 1.0 - speed * 0.00032 - this.currentAirTime * 0.05));

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 5.2);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 3.0);

    return this.getHudSnapshot();
  }

  private awardFlip(isBackflip: boolean) {
    this.flips += 1;
    const bonus = 15;
    this.coinsThisRun += bonus;
    this.boost = Math.min(100, this.boost + 35);
    this.spawnCallout(isBackflip ? 'BACKFLIP!' : 'FRONTFLIP!', '+15 coins', '#F59E0B');
    this.spawnConfetti(this.x, this.y - 30, 18);
    soundEngine.playFlip();
  }

  private handleLanding() {
    if (this.currentAirTime >= 1.1) {
      this.bestAirTime = Math.max(this.bestAirTime, this.currentAirTime);
      const bonus = 10;
      this.coinsThisRun += bonus;
      this.spawnCallout('BIG AIR', `${this.currentAirTime.toFixed(1)}s · +${bonus}`, '#38BDF8');
      soundEngine.playCoin(true);
    }
    const palette = this.isDark ? this.stage.darkPalette : this.stage.lightPalette;
    this.spawnBurst(this.rearWheel.worldX, this.rearWheel.worldY + this.vehicle.wheelRadius * 0.5, palette.dustColor, 8);
    this.spawnBurst(this.frontWheel.worldX, this.frontWheel.worldY + this.vehicle.wheelRadius * 0.5, palette.dustColor, 6);
  }

  private checkPickups() {
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.collected) continue;
      if (Math.hypot(c.x - this.x, c.y - this.y) < 54) {
        c.collected = true;
        this.coinsThisRun += c.value;
        this.spawnBurst(c.x, c.y, '#FBBF24', 6);
        soundEngine.playCoin(c.value >= 100);
      }
    }

    for (let i = 0; i < this.fuelCans.length; i++) {
      const f = this.fuelCans[i];
      if (f.collected) continue;
      if (Math.hypot(f.x - this.x, f.y - this.y) < 60) {
        f.collected = true;
        this.fuel = this.vehicle.fuelCapacity;
        this.spawnCallout('FUEL FULL', 'Tank refilled!', '#EF4444');
        this.spawnBurst(f.x, f.y, '#EF4444', 10);
        soundEngine.playFuel();
      }
    }
  }

  private emitDriveParticles(activeGas: boolean, activeBoost: boolean, fx: number, fy: number) {
    const palette = this.isDark ? this.stage.darkPalette : this.stage.lightPalette;

    if (this.rearWheel.grounded && (activeGas || Math.abs(this.vx) > 200) && Math.random() < 0.6) {
      this.particles.push({
        x: this.rearWheel.worldX - fx * 12,
        y: this.rearWheel.worldY + this.vehicle.wheelRadius * 0.78,
        vx: -fx * (90 + Math.random() * 90),
        vy: -40 - Math.random() * 65,
        size: 3.5 + Math.random() * 5,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.25,
        color: palette.dustColor,
      });
    }

    if (activeBoost) {
      for (let i = 0; i < 2; i++) {
        this.particles.push({
          x: this.x - fx * (this.vehicle.chassisLength * 0.56),
          y: this.y - fy * (this.vehicle.chassisLength * 0.56) + (Math.random() - 0.5) * 10,
          vx: -fx * (240 + Math.random() * 140),
          vy: -fy * 220 + (Math.random() - 0.5) * 45,
          size: 5 + Math.random() * 6,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.14,
          color: Math.random() < 0.5 ? '#F59E0B' : '#38BDF8',
        });
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 75 + Math.random() * 150;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 3 + Math.random() * 4,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        color,
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number) {
    const colors = ['#FACC15', '#F472B6', '#38BDF8', '#4ADE80', '#FB923C', '#A78BFA'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd = 110 + Math.random() * 240;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 60,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 5 + Math.random() * 5,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.7,
        color: colors[i % colors.length],
        rect: true,
      });
    }
  }

  private spawnCallout(text: string, sub: string, color: string) {
    this.callouts.push({
      text, sub,
      x: this.x,
      y: this.y - 78,
      vy: -56,
      life: 0,
      maxLife: 1.35,
      color,
    });
    this.activeCalloutText = `${text} ${sub}`;
    this.calloutBannerTimer = 1.4;
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.rect ? 260 : 120) * dt;
    }
  }

  private updateCallouts(dt: number) {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y += c.vy * dt;
      c.vy *= 0.94;
    }
  }

  getHudSnapshot(): HudSnapshot {
    return {
      distance: this.distance,
      bestDistance: Math.max(this.bestDistance, this.distance),
      targetDistance: this.targetDistance,
      level: this.level,
      speedKmh: Math.round(Math.hypot(this.vx, this.vy) * 0.12),
      rpm: Math.min(1, this.rpm),
      fuel: this.fuel,
      maxFuel: this.vehicle.fuelCapacity,
      boost: this.boost,
      coinsThisRun: this.coinsThisRun,
      flips: this.flips,
      airTimeBest: this.bestAirTime,
      activeGas: this.lastGas,
      activeBrake: this.lastBrake,
      activeBoost: this.lastBoost,
      gameOverReason: this.gameOverReason,
      isNewRecord: this.isNewRecord,
      calloutText: this.activeCalloutText,
    };
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const palette = this.isDark ? this.stage.darkPalette : this.stage.lightPalette;

    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    if (palette.isNight) {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const sx = ((s.x * 1.6 - this.camX * 0.04) % width + width) % width;
        const sy = (s.y / 1000) * height * 0.62;
        const twinkle = 0.7 + Math.sin(this.elapsed * 2.2 + i) * 0.3;
        ctx.fillStyle = `rgba(255,255,255,${s.a * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (palette.rainbow) {
      const rx = width * 0.52;
      const ry = height * 0.78;
      const rbColors = ['#EF4444', '#F97316', '#FACC15', '#4ADE80', '#38BDF8', '#A78BFA'];
      ctx.save();
      ctx.globalAlpha = palette.isNight ? 0.25 : 0.38;
      rbColors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(rx, ry, Math.min(width, height) * 0.48 - i * 10, Math.PI, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (palette.aurora) {
      ctx.save();
      ctx.globalAlpha = palette.isNight ? 0.34 : 0.2;
      const ag = ctx.createLinearGradient(0, height * 0.08, 0, height * 0.38);
      ag.addColorStop(0, 'rgba(52,211,153,0)');
      ag.addColorStop(0.5, 'rgba(52,211,153,0.75)');
      ag.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.35);
      for (let x = 0; x <= width; x += 36) {
        const y = height * 0.18 + Math.sin(x * 0.008 + this.elapsed * 0.5) * 30 + Math.cos(x * 0.015) * 16;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const sunX = width * 0.78;
    const sunY = height * 0.21;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 125);
    glow.addColorStop(0, palette.sunGlow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 125, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, this.stage.id === 'moon' ? 44 : 34, 0, Math.PI * 2);
    ctx.fill();
    if (this.stage.id === 'moon') {
      ctx.fillStyle = palette.skyTop;
      ctx.beginPath();
      ctx.arc(sunX + 18, sunY - 6, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.stage.id !== 'moon') {
      ctx.fillStyle = palette.cloudColor;
      for (let i = 0; i < 6; i++) {
        const cx = (((i * 310 + this.elapsed * 10) - this.camX * 0.08) % (width + 260) + (width + 260)) % (width + 260) - 130;
        const cy = height * (0.14 + (i % 3) * 0.08);
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
        ctx.arc(cx + 52, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Unique handcrafted background scenery per map!
    this.drawStageBackdropLandmarks(ctx, width, height, palette);

    this.drawParallaxRidge(ctx, width, height, 0.14, height * 0.56, 75, palette.farHill, 0.0028);
    this.drawParallaxRidge(ctx, width, height, 0.28, height * 0.67, 56, palette.midHill, 0.0046);

    ctx.save();
    // Place car cleanly in upper-middle viewport well clear of bottom pedals
    ctx.translate(width * 0.36, height * 0.48);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const viewHalfW = width / this.camZoom;
    const minX = this.camX - viewHalfW * 0.72;
    const maxX = this.camX + viewHalfW * 1.1;

    this.drawTerrainProps(ctx, minX, maxX, palette.propColor);
    if (palette.isNight) this.drawHeadlights(ctx);
    this.drawTerrain(ctx, minX, maxX, height / this.camZoom + 480, palette);
    this.drawDistanceMarkers(ctx, minX, maxX);
    if (this.targetDistance > 0) this.drawFinishArch(ctx);
    this.drawCoins(ctx, minX, maxX);
    this.drawFuelCans(ctx, minX, maxX);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      if (p.rect) {
        ctx.translate(p.x, p.y);
        ctx.rotate(this.elapsed * 7 + i);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    this.drawVehicle(ctx);

    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      const alpha = Math.max(0, 1 - c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.font = '800 22px Archivo, system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 4;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.strokeText(c.sub, c.x, c.y + 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.sub, c.x, c.y + 18);
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  private drawParallaxRidge(ctx: CanvasRenderingContext2D, width: number, height: number, parallax: number, baseY: number, amp: number, color: string, freq: number) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 28; sx += 28) {
      const wx = sx + this.camX * parallax;
      const y = baseY - Math.sin(wx * freq) * amp * 0.65 - Math.cos(wx * freq * 1.9 + 1.2) * amp * 0.35;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  private drawStageBackdropLandmarks(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    palette: StageSpec['lightPalette']
  ) {
    const id = this.stage.id;
    ctx.save();

    if (id === 'synthwave') {
      // Giant striped retro sun & perspective neon grid
      const sx = width * 0.5;
      const sy = height * 0.42;
      const sr = Math.min(width, height) * 0.18;
      const sunG = ctx.createLinearGradient(sx, sy - sr, sx, sy + sr);
      sunG.addColorStop(0, '#FDE047');
      sunG.addColorStop(0.55, '#FB923C');
      sunG.addColorStop(1, '#EC4899');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.skyBottom;
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(sx - sr, sy + sr * 0.1 + i * 11, sr * 2, 2.5 + i * 0.8);
      }
      ctx.strokeStyle = 'rgba(232,121,249,0.28)';
      ctx.lineWidth = 1.5;
      for (let y = height * 0.52; y < height; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else if (id === 'galaxy') {
      // Massive ringed gas giant + shooting star
      const px = width * 0.24;
      const py = height * 0.26;
      const pr = 56;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.26);
      ctx.strokeStyle = 'rgba(244,114,182,0.55)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.9, pr * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const pg = ctx.createRadialGradient(px - 16, py - 16, 10, px, py, pr);
      pg.addColorStop(0, '#C084FC');
      pg.addColorStop(0.6, '#4F46E5');
      pg.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      const shotX = ((this.elapsed * 140) % (width + 200)) - 100;
      ctx.strokeStyle = 'rgba(103,232,249,0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(shotX, height * 0.12);
      ctx.lineTo(shotX - 65, height * 0.08);
      ctx.stroke();
    } else if (id === 'volcano') {
      // Erupting distant volcano peak with glowing caldera
      const vx = (((width * 0.65 - this.camX * 0.05) % (width + 300)) + (width + 300)) % (width + 300) - 100;
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.moveTo(vx - 150, height * 0.72);
      ctx.lineTo(vx - 26, height * 0.28);
      ctx.lineTo(vx + 26, height * 0.28);
      ctx.lineTo(vx + 165, height * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.ellipse(vx, height * 0.285, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rising embers
      for (let i = 0; i < 12; i++) {
        const ex = (vx - 60 + i * 11 + Math.sin(this.elapsed * 2 + i) * 14);
        const ey = height * 0.28 - ((this.elapsed * 45 + i * 24) % 120);
        ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#FB923C';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'beach' || id === 'sunset') {
      // Sparkling ocean horizon band + lighthouse/sailboat
      ctx.fillStyle = id === 'beach' ? 'rgba(14,165,233,0.48)' : 'rgba(251,146,60,0.34)';
      ctx.fillRect(0, height * 0.56, width, height * 0.2);
      const bx = (((width * 0.72 - this.camX * 0.04) % (width + 200)) + (width + 200)) % (width + 200) - 80;
      if (id === 'beach') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, height * 0.44, 14, 48);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(bx, height * 0.48, 14, 12);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(bx + 7, height * 0.43, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sailboat silhouette
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(bx, height * 0.58);
        ctx.lineTo(bx + 36, height * 0.58);
        ctx.lineTo(bx + 28, height * 0.595);
        ctx.lineTo(bx + 8, height * 0.595);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx + 18, height * 0.58);
        ctx.lineTo(bx + 18, height * 0.51);
        ctx.lineTo(bx + 32, height * 0.57);
        ctx.closePath();
        ctx.fill();
      }
    } else if (id === 'candy') {
      // Distant pastel candy castle silhouette
      const cx = (((width * 0.62 - this.camX * 0.04) % (width + 240)) + (width + 240)) % (width + 240) - 80;
      ctx.fillStyle = 'rgba(255,241,242,0.75)';
      ctx.fillRect(cx - 28, height * 0.44, 56, 60);
      ctx.fillRect(cx - 40, height * 0.39, 16, 65);
      ctx.fillRect(cx + 24, height * 0.39, 16, 65);
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.moveTo(cx - 44, height * 0.39);
      ctx.lineTo(cx - 32, height * 0.33);
      ctx.lineTo(cx - 20, height * 0.39);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 20, height * 0.39);
      ctx.lineTo(cx + 32, height * 0.33);
      ctx.lineTo(cx + 44, height * 0.39);
      ctx.fill();
    } else if (id === 'jungle') {
      // Ancient stepped temple pyramid + distant waterfall
      const tx = (((width * 0.6 - this.camX * 0.05) % (width + 300)) + (width + 300)) % (width + 300) - 100;
      ctx.fillStyle = 'rgba(20,83,45,0.52)';
      for (let tier = 0; tier < 4; tier++) {
        const w = 110 - tier * 22;
        ctx.fillRect(tx - w / 2, height * 0.56 - tier * 18, w, 18);
      }
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      ctx.fillRect(tx + 96, height * 0.42, 18, height * 0.3);
    } else if (id === 'crystal') {
      // Hanging glowing stalactites from cave ceiling
      for (let i = 0; i < 14; i++) {
        const sx = (((i * 115) - this.camX * 0.06) % (width + 140) + (width + 140)) % (width + 140) - 40;
        const sh = 40 + (i % 4) * 24;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(167,139,250,0.42)' : 'rgba(34,211,238,0.38)';
        ctx.beginPath();
        ctx.moveTo(sx - 16, 0);
        ctx.lineTo(sx, sh);
        ctx.lineTo(sx + 16, 0);
        ctx.closePath();
        ctx.fill();
      }
    } else if (id === 'haunted') {
      // Gothic hillside castle + flying bats
      const hx = (((width * 0.68 - this.camX * 0.05) % (width + 260)) + (width + 260)) % (width + 260) - 80;
      ctx.fillStyle = 'rgba(17,2,33,0.72)';
      ctx.fillRect(hx - 24, height * 0.42, 48, 80);
      ctx.fillRect(hx - 36, height * 0.36, 16, 86);
      ctx.fillRect(hx + 20, height * 0.34, 16, 88);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(hx - 6, height * 0.46, 5, 9);
      ctx.fillRect(hx + 4, height * 0.46, 5, 9);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const bx = ((i * 210 + this.elapsed * 32) % (width + 100)) - 50;
        const by = height * (0.16 + (i % 3) * 0.07) + Math.sin(this.elapsed * 6 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by);
        ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 5, bx + 8, by);
        ctx.stroke();
      }
    } else if (id === 'mars') {
      // Twin pale moons + colony dome silhouette
      ctx.fillStyle = 'rgba(254,243,199,0.55)';
      ctx.beginPath();
      ctx.arc(width * 0.28, height * 0.22, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width * 0.34, height * 0.16, 10, 0, Math.PI * 2);
      ctx.fill();
      const dx = (((width * 0.66 - this.camX * 0.04) % (width + 240)) + (width + 240)) % (width + 240) - 80;
      ctx.fillStyle = 'rgba(56,189,248,0.42)';
      ctx.beginPath();
      ctx.arc(dx, height * 0.56, 30, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (id === 'bamboo') {
      // Misty wooden pagoda silhouette
      const bx = (((width * 0.65 - this.camX * 0.05) % (width + 260)) + (width + 260)) % (width + 260) - 80;
      ctx.fillStyle = 'rgba(6,78,59,0.5)';
      for (let t = 0; t < 3; t++) {
        const w = 52 - t * 10;
        const y = height * 0.52 - t * 20;
        ctx.fillRect(bx - w * 0.35, y, w * 0.7, 16);
        ctx.fillRect(bx - w * 0.55, y - 4, w * 1.1, 6);
      }
    } else if (id === 'clouds') {
      // Floating mini sky island castle
      const ix = (((width * 0.3 - this.camX * 0.04) % (width + 260)) + (width + 260)) % (width + 260) - 80;
      const iy = height * 0.28 + Math.sin(this.elapsed * 1.4) * 6;
      ctx.fillStyle = 'rgba(180,140,100,0.6)';
      ctx.beginPath();
      ctx.moveTo(ix - 36, iy);
      ctx.lineTo(ix + 36, iy);
      ctx.lineTo(ix, iy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(ix - 18, iy - 22, 36, 22);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(ix - 20, iy - 22);
      ctx.lineTo(ix, iy - 38);
      ctx.lineTo(ix + 20, iy - 22);
      ctx.fill();
    } else if (id === 'toybox') {
      // Festive overhead triangle bunting flags
      const bCols = ['#EF4444', '#FACC15', '#3B82F6', '#10B981', '#EC4899'];
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.14);
      ctx.quadraticCurveTo(width * 0.5, height * 0.26, width, height * 0.14);
      ctx.stroke();
      for (let i = 1; i < 16; i++) {
        const t = i / 16;
        const x = t * width;
        const y = (1 - t) * (1 - t) * height * 0.14 + 2 * (1 - t) * t * height * 0.26 + t * t * height * 0.14;
        ctx.fillStyle = bCols[i % bCols.length];
        ctx.beginPath();
        ctx.moveTo(x - 9, y);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x, y + 18);
        ctx.closePath();
        ctx.fill();
      }
    } else if (id === 'autumn') {
      // Gently falling crimson & amber maple leaves
      for (let i = 0; i < 14; i++) {
        const lx = ((i * 105 + this.elapsed * 22 + Math.sin(this.elapsed * 2 + i) * 18) % width);
        const ly = ((i * 68 + this.elapsed * 32) % (height * 0.85));
        ctx.fillStyle = i % 2 === 0 ? '#EA580C' : '#FACC15';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 6, 3.5, this.elapsed + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawTerrainProps(ctx: CanvasRenderingContext2D, minX: number, maxX: number, color: string) {
    const spacing = 190;
    const startIdx = Math.floor(minX / spacing);
    const endIdx = Math.ceil(maxX / spacing);
    const style = this.stage.propStyle;

    for (let idx = startIdx; idx <= endIdx; idx++) {
      if (idx < 1) continue;
      let prop = this.terrainProps.get(idx);
      if (!prop) {
        prop = { kind: Math.abs(idx * 17) % 3, scale: 0.8 + ((Math.abs(idx * 31) % 42) / 100) };
        this.terrainProps.set(idx, prop);
      }
      const x = idx * spacing + ((idx * 53) % 42);
      const y = this.getTerrainY(x);
      const s = prop.scale;

      ctx.fillStyle = color;
      if (style === 'pine') {
        ctx.beginPath();
        ctx.moveTo(x, y - 58 * s);
        ctx.lineTo(x - 20 * s, y - 14 * s);
        ctx.lineTo(x + 20 * s, y - 14 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(x - 4 * s, y - 15 * s, 8 * s, 18 * s);
      } else if (style === 'cactus') {
        ctx.fillRect(x - 5 * s, y - 48 * s, 10 * s, 50 * s);
        ctx.fillRect(x - 16 * s, y - 34 * s, 12 * s, 7 * s);
        ctx.fillRect(x - 16 * s, y - 44 * s, 7 * s, 16 * s);
        ctx.fillRect(x + 5 * s, y - 28 * s, 11 * s, 7 * s);
        ctx.fillRect(x + 9 * s, y - 38 * s, 7 * s, 16 * s);
      } else if (style === 'lollipop') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x - 3 * s, y - 44 * s, 6 * s, 46 * s);
        ctx.fillStyle = idx % 2 === 0 ? '#F472B6' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(x, y - 52 * s, 16 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y - 52 * s, 9 * s, 0, Math.PI * 1.4);
        ctx.stroke();
      } else if (style === 'crystal') {
        ctx.beginPath();
        ctx.moveTo(x - 10 * s, y + 4);
        ctx.lineTo(x - 4 * s, y - 38 * s);
        ctx.lineTo(x + 4 * s, y - 44 * s);
        ctx.lineTo(x + 12 * s, y + 4);
        ctx.closePath();
        ctx.fill();
      } else if (style === 'bamboo') {
        ctx.fillRect(x - 4 * s, y - 62 * s, 7 * s, 64 * s);
        ctx.fillRect(x + 7 * s, y - 48 * s, 6 * s, 50 * s);
      } else if (style === 'palm') {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(x - 4 * s, y - 54 * s, 8 * s, 56 * s);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x - 16 * s, y - 54 * s, 18 * s, 6 * s, -0.35, 0, Math.PI * 2);
        ctx.ellipse(x + 16 * s, y - 54 * s, 18 * s, 6 * s, 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === 'lantern') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 2 * s, y - 46 * s, 4 * s, 48 * s);
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(x, y - 46 * s, 9 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === 'block') {
        const blockCols = ['#EF4444', '#3B82F6', '#FACC15', '#10B981'];
        ctx.fillStyle = blockCols[Math.abs(idx) % 4];
        ctx.fillRect(x - 14 * s, y - 28 * s, 28 * s, 30 * s);
      } else {
        ctx.beginPath();
        ctx.moveTo(x - 18 * s, y + 4);
        ctx.lineTo(x - 8 * s, y - 18 * s);
        ctx.lineTo(x + 9 * s, y - 14 * s);
        ctx.lineTo(x + 18 * s, y + 4);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawTerrain(ctx: CanvasRenderingContext2D, minX: number, maxX: number, bottomExtent: number, palette: StageSpec['lightPalette']) {
    const step = 14;
    const startX = Math.floor(minX / step) * step - step;
    const endX = Math.ceil(maxX / step) * step + step;
    const deepY = this.camY + bottomExtent;

    const gGrad = ctx.createLinearGradient(0, this.camY - 120, 0, this.camY + 420);
    gGrad.addColorStop(0, palette.groundFill);
    gGrad.addColorStop(1, palette.groundDeep);

    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(startX, deepY);
    for (let x = startX; x <= endX; x += step) ctx.lineTo(x, this.getTerrainY(x));
    ctx.lineTo(endX, deepY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += step) {
      const y = this.getTerrainY(x) + 36;
      if (x === startX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = palette.surfaceLip;
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let x = startX; x <= endX; x += step) {
      const y = this.getTerrainY(x) + 4;
      if (x === startX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = palette.surfaceHighlight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += step) {
      const y = this.getTerrainY(x) - 1;
      if (x === startX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Unique surface accents for special maps (sprinkles, dashed asphalt, toy block studs, lava veins)
    if (this.stage.id === 'sunset' || this.stage.id === 'synthwave') {
      ctx.save();
      ctx.strokeStyle = this.stage.id === 'synthwave' ? '#22D3EE' : '#FDE047';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 18]);
      ctx.beginPath();
      for (let x = startX; x <= endX; x += step) {
        const y = this.getTerrainY(x) + 12;
        if (x === startX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (this.stage.id === 'toybox') {
      const cols = ['#EF4444', '#3B82F6', '#FACC15', '#10B981'];
      for (let x = startX; x <= endX; x += 42) {
        const y = this.getTerrainY(x);
        ctx.fillStyle = cols[Math.abs(Math.floor(x / 42)) % 4];
        ctx.fillRect(x, y + 12, 34, 20);
      }
    } else if (this.stage.id === 'candy') {
      const spCols = ['#FFFFFF', '#FDE047', '#38BDF8', '#4ADE80'];
      for (let x = startX; x <= endX; x += 28) {
        const y = this.getTerrainY(x);
        ctx.fillStyle = spCols[Math.abs(Math.floor(x / 28)) % 4];
        ctx.fillRect(x, y + 5, 8, 3);
      }
    }
  }

  private drawDistanceMarkers(ctx: CanvasRenderingContext2D, minX: number, maxX: number) {
    const startM = Math.max(100, Math.floor((minX - 120) / PIXELS_PER_METER / 100) * 100);
    const endM = Math.ceil((maxX - 120) / PIXELS_PER_METER / 100) * 100;
    for (let m = startM; m <= endM; m += 100) {
      const mx = 120 + m * PIXELS_PER_METER;
      const my = this.getTerrainY(mx);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, my - 56);
      ctx.stroke();
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(mx - 24, my - 68, 48, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${m}m`, mx, my - 54);
    }
  }

  private drawFinishArch(ctx: CanvasRenderingContext2D) {
    const fx = 120 + this.targetDistance * PIXELS_PER_METER;
    const fy = this.getTerrainY(fx);
    ctx.save();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy - 124);
    ctx.stroke();

    // Checkered banner
    const bx = fx - 44;
    const by = fy - 134;
    const cols = 8;
    const cw = 11;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(bx + c * cw, by + r * 11, cw, 11);
      }
    }
    ctx.fillStyle = '#10B981';
    ctx.fillRect(bx, by - 22, cols * cw, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 11px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FINISH · LV ${this.level}`, fx, by - 8);
    ctx.restore();
  }

  private drawCoins(ctx: CanvasRenderingContext2D, minX: number, maxX: number) {
    const pulse = Math.sin(this.elapsed * 5.2) * 0.14 + 0.86;
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.collected || c.x < minX - 40 || c.x > maxX + 40) continue;
      const r = 13.5;
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(this.elapsed * 4 + c.x * 0.03) * 3);
      ctx.scale(pulse, 1);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', 0, 0.5);
      ctx.restore();
    }
  }

  private drawFuelCans(ctx: CanvasRenderingContext2D, minX: number, maxX: number) {
    for (let i = 0; i < this.fuelCans.length; i++) {
      const f = this.fuelCans[i];
      if (f.collected || f.x < minX - 40 || f.x > maxX + 40) continue;
      ctx.save();
      ctx.translate(f.x, f.y + Math.sin(this.elapsed * 3.8 + f.x * 0.02) * 4);
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 32);
      glow.addColorStop(0, 'rgba(239,68,68,0.45)');
      glow.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#FEE2E2';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -18, 28, 34, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(6, -24, 6, 6);
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(-9, -13, 10, 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 10px Archivo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FUEL', 0, 8);
      ctx.restore();
    }
  }

  private drawHeadlights(ctx: CanvasRenderingContext2D) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const lx = this.x + this.vehicle.chassisLength * 0.45 * cos;
    const ly = this.y + this.vehicle.chassisLength * 0.45 * sin;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(this.angle);
    const grad = ctx.createLinearGradient(0, 0, 290, 0);
    grad.addColorStop(0, 'rgba(254,240,138,0.3)');
    grad.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(290, -76);
    ctx.lineTo(290, 84);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private shadeHex(hex: string, factor: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
    const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  private drawCoilShock(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    accent: string
  ) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;

    // Control arm
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 2);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Damper rod
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Helical coil spring
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    const coils = 5;
    for (let i = 0; i <= coils; i++) {
      const t = 0.2 + (i / coils) * 0.56;
      const side = i % 2 === 0 ? -4.5 : 4.5;
      const px = x1 + dx * t + nx * side;
      const py = y1 + dy * t + ny * side;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  private drawRealisticWheel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    rot: number,
    accent: string,
    style: string
  ) {
    // Static brake caliper behind spokes
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.44, -0.5, 0.75);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Rotated tire & multi-spoke alloy rim
    ctx.rotate(rot);

    // Aggressive tread blocks
    const lugCount = style === 'monster' ? 14 : style === 'formula' ? 0 : 12;
    if (lugCount > 0) {
      ctx.fillStyle = '#0F172A';
      for (let i = 0; i < lugCount; i++) {
        const a = (Math.PI * 2 * i) / lugCount;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-3.2, -r - 1.2, 6.4, 3.8);
        ctx.restore();
      }
    }

    // Rubber tire sidewall gradient
    const tireGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.42, 0, 0, r);
    tireGrad.addColorStop(0, '#334155');
    tireGrad.addColorStop(0.55, '#18181B');
    tireGrad.addColorStop(1, '#09090B');
    ctx.fillStyle = tireGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Sidewall groove ring
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // Deep dark inner barrel
    const rimR = style === 'formula' ? r * 0.62 : r * 0.56;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, rimR, 0, Math.PI * 2);
    ctx.fill();

    // Machined outer lip
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, rimR - 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Ventilated disc brake rotor
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, 0, rimR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Multi-spoke alloy pattern
    const spokes = style === 'bike' ? 8 : style === 'formula' ? 6 : 5;
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = style === 'bike' ? 1.8 : 2.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < spokes; i++) {
      const a = (Math.PI * 2 * i) / spokes;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rimR * 0.24, Math.sin(a) * rimR * 0.24);
      ctx.lineTo(Math.cos(a) * (rimR - 1.5), Math.sin(a) * (rimR - 1.5));
      ctx.stroke();
    }

    // Center lock hub cap
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, rimR * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, rimR * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawMetallicPanel(
    ctx: CanvasRenderingContext2D,
    baseColor: string,
    yTop: number,
    yBot: number
  ) {
    const grad = ctx.createLinearGradient(0, yTop, 0, yBot);
    grad.addColorStop(0, this.shadeHex(baseColor, 1.26));
    grad.addColorStop(0.45, baseColor);
    grad.addColorStop(1, this.shadeHex(baseColor, 0.58));
    ctx.fillStyle = grad;
  }

  private drawTintedGlass(ctx: CanvasRenderingContext2D, pathFn: () => void) {
    ctx.save();
    pathFn();
    const g = ctx.createLinearGradient(-15, -36, 22, -6);
    g.addColorStop(0, '#334155');
    g.addColorStop(0.4, '#0F172A');
    g.addColorStop(1, '#1E293B');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();
    // Diagonal sky reflection highlight
    ctx.fillStyle = 'rgba(226, 232, 240, 0.26)';
    ctx.beginPath();
    ctx.moveTo(-18, -42);
    ctx.lineTo(-4, -42);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    pathFn();
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawVehicle(ctx: CanvasRenderingContext2D) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const style = this.vehicle.bodyStyle;

    // Suspension coil-overs behind chassis
    [this.rearWheel, this.frontWheel].forEach((w) => {
      const mx = this.x + w.mountX * cos - w.mountY * sin;
      const my = this.y + w.mountX * sin + w.mountY * cos;
      this.drawCoilShock(ctx, mx, my, w.worldX, w.worldY, this.vehicle.accentColor);
    });

    // Driver helmet + waving racing scarf (skip full open head inside sealed truck/monster)
    const openCockpit = style === 'buggy' || style === 'bike' || style === 'jeep' || style === 'kart' || style === 'rover' || style === 'formula';
    if (openCockpit) {
      ctx.save();
      ctx.translate(this.headX, this.headY);
      ctx.rotate(this.angle * 0.85);
      // Scarf flutter
      ctx.strokeStyle = this.vehicle.accentColor;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      const wave = Math.sin(this.elapsed * 16) * (3.5 + Math.min(7, Math.abs(this.vx) * 0.014));
      ctx.beginPath();
      ctx.moveTo(-4, 8);
      ctx.quadraticCurveTo(-18, 8 + wave * 0.6, -27, 11 + wave);
      ctx.stroke();
      // Racing suit torso
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-6, 5, 12, 15, 4);
      ctx.fill();
      ctx.fillStyle = this.vehicle.accentColor;
      ctx.fillRect(-5, 9, 10, 3);
      // Realistic glossy helmet
      const hg = ctx.createRadialGradient(-3, -4, 1, 0, 0, this.vehicle.headRadius);
      hg.addColorStop(0, '#FFFFFF');
      hg.addColorStop(0.55, '#E2E8F0');
      hg.addColorStop(1, '#64748B');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, this.vehicle.headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Racing stripe
      ctx.fillStyle = this.vehicle.accentColor;
      ctx.fillRect(-2, -this.vehicle.headRadius + 0.5, 4, this.vehicle.headRadius * 0.72);
      // Smoked visor with glint
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.roundRect(1.5, -5.5, this.vehicle.headRadius - 1, 7.5, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(125,211,252,0.5)';
      ctx.fillRect(3.5, -4, this.vehicle.headRadius - 5, 2);
      ctx.restore();
    }

    // Chassis rendered by realistic bodyStyle silhouette
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const len = this.vehicle.chassisLength;
    const h = this.vehicle.chassisHeight;

    // Dark exhaust pipe
    ctx.fillStyle = '#475569';
    ctx.fillRect(-len * 0.54, h * 0.14, 12, 5);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-len * 0.56, h * 0.15, 3, 3);

    if (style === 'buggy') {
      // Exposed tubular roll cage
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, h * 0.16);
      ctx.lineTo(-len * 0.28, -h * 1.18);
      ctx.lineTo(len * 0.14, -h * 0.96);
      ctx.lineTo(len * 0.42, h * 0.12);
      ctx.moveTo(-len * 0.18, -h * 0.4);
      ctx.lineTo(-len * 0.28, -h * 1.18);
      ctx.stroke();

      // Rear carbon wing
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-len * 0.52, -h * 1.14, 18, 5);
      ctx.fillRect(-len * 0.44, -h * 1.12, 4, h * 0.85);

      // Tapered Baja body shell
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.36, h * 0.46);
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, h * 0.42);
      ctx.lineTo(-len * 0.4, -h * 0.34);
      ctx.lineTo(len * 0.22, -h * 0.26);
      ctx.lineTo(len * 0.52, h * 0.14);
      ctx.lineTo(len * 0.5, h * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Side racing stripe + skid plate
      ctx.fillStyle = this.vehicle.stripeColor;
      ctx.fillRect(-len * 0.36, h * 0.04, len * 0.72, 4.5);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(len * 0.34, h * 0.34, 16, 4);
    } else if (style === 'bike') {
      // Rear swingarm + front forks
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, h * 0.3);
      ctx.lineTo(-len * 0.08, h * 0.12);
      ctx.moveTo(len * 0.22, -h * 0.52);
      ctx.lineTo(len * 0.42, h * 0.34);
      ctx.stroke();

      // Engine block + exhaust header
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-len * 0.16, -h * 0.1, len * 0.34, h * 0.42, 4);
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(len * 0.06, h * 0.18);
      ctx.lineTo(-len * 0.14, h * 0.24);
      ctx.lineTo(-len * 0.48, -h * 0.12);
      ctx.stroke();

      // Sculpted sport/dirt fairing & fuel tank
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.64, -h * 0.02);
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, -h * 0.26);
      ctx.lineTo(-len * 0.08, -h * 0.36);
      ctx.lineTo(len * 0.22, -h * 0.62);
      ctx.lineTo(len * 0.48, -h * 0.34);
      ctx.lineTo(len * 0.22, -h * 0.12);
      ctx.lineTo(-len * 0.12, -h * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Stepped leather seat
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.roundRect(-len * 0.28, -h * 0.36, 28, 7, 3);
      ctx.fill();
      // Handlebars
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(len * 0.22, -h * 0.62);
      ctx.lineTo(len * 0.12, -h * 0.88);
      ctx.stroke();
    } else if (style === 'rover') {
      // Gold foil chassis deck
      this.drawMetallicPanel(ctx, '#E2E8F0', -h * 0.12, h * 0.42);
      ctx.beginPath();
      ctx.roundRect(-len * 0.48, -h * 0.12, len * 0.96, h * 0.52, 4);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Under-belly truss
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-len * 0.42, h * 0.22, len * 0.84, h * 0.2);

      // Comms dish mast
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-len * 0.32, -h * 0.12);
      ctx.lineTo(-len * 0.32, -h * 1.4);
      ctx.stroke();
      ctx.strokeStyle = this.vehicle.accentColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-len * 0.32, -h * 1.42, 11, 0.25, Math.PI * 0.9);
      ctx.stroke();

      // Forward pressurized canopy pod
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.72, h * 0.08);
      ctx.beginPath();
      ctx.roundRect(len * 0.06, -h * 0.72, len * 0.4, h * 0.74, 9);
      ctx.fill();
      this.drawTintedGlass(ctx, () => {
        ctx.beginPath();
        ctx.roundRect(len * 0.2, -h * 0.62, len * 0.22, h * 0.42, 5);
      });
      // Solar wing strip
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(-len * 0.42, -h * 0.06, len * 0.42, 6);
    } else if (style === 'monster' || style === 'truck') {
      // Heavy steel ladder frame underbody
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-len * 0.44, h * 0.24, len * 0.88, h * 0.26);

      // Pickup bed + muscular lower body
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.56, h * 0.38);
      ctx.beginPath();
      ctx.roundRect(-len * 0.5, -h * 0.52, len * 1.0, h * 0.86, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pickup cab upper shell
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 1.12, -h * 0.48);
      ctx.beginPath();
      ctx.moveTo(-len * 0.16, -h * 0.5);
      ctx.lineTo(-len * 0.08, -h * 1.12);
      ctx.lineTo(len * 0.24, -h * 1.12);
      ctx.lineTo(len * 0.34, -h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side window + windshield glass
      this.drawTintedGlass(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(-len * 0.09, -h * 0.54);
        ctx.lineTo(-len * 0.04, -h * 0.96);
        ctx.lineTo(len * 0.2, -h * 0.96);
        ctx.lineTo(len * 0.27, -h * 0.54);
        ctx.closePath();
      });

      // Roof light bar + bullbar
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-len * 0.04, -h * 1.24, len * 0.24, 5);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(len * 0.14, -h * 1.24, 6, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(len * 0.48, -h * 0.16, 7, h * 0.48);

      // Door handle + racing stripe
      ctx.fillStyle = this.vehicle.stripeColor;
      ctx.fillRect(-len * 0.46, -h * 0.02, len * 0.9, 5);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(len * 0.04, -h * 0.26, 7, 3);
    } else if (style === 'formula') {
      // Carbon rear wing & endplates
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-len * 0.56, -h * 1.22, 18, 6);
      ctx.fillRect(-len * 0.5, -h * 1.22, 4.5, h * 1.32);
      // Carbon front splitter
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(len * 0.42, h * 0.36, 16, 5);

      // Low-slung aero monocoque
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.52, h * 0.44);
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, h * 0.42);
      ctx.lineTo(-len * 0.42, -h * 0.48);
      ctx.lineTo(-len * 0.1, -h * 0.48);
      ctx.lineTo(len * 0.1, -h * 0.28);
      ctx.lineTo(len * 0.56, h * 0.22);
      ctx.lineTo(len * 0.52, h * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Side air intake + stripe
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-len * 0.12, -h * 0.24, 18, 8);
      ctx.fillStyle = this.vehicle.stripeColor;
      ctx.fillRect(-len * 0.38, h * 0.06, len * 0.78, 4);
    } else if (style === 'kart') {
      // Rear spoiler
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-len * 0.5, -h * 0.92, 12, 5);
      ctx.fillRect(-len * 0.44, -h * 0.92, 3, h * 0.6);

      // Sculpted aerodynamic sidepod shell
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.38, h * 0.46);
      ctx.beginPath();
      ctx.roundRect(-len * 0.46, -h * 0.34, len * 0.94, h * 0.78, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = this.vehicle.accentColor;
      ctx.fillRect(-len * 0.36, -h * 0.12, len * 0.72, 6);
      ctx.fillStyle = this.vehicle.stripeColor;
      ctx.fillRect(-len * 0.32, h * 0.14, len * 0.64, 4);
    } else {
      // Detailed realistic 4x4 Jeep / SUV
      // Heavy tubular roll cage
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-len * 0.36, -h * 0.22);
      ctx.lineTo(-len * 0.3, -h * 1.18);
      ctx.lineTo(len * 0.16, -h * 1.18);
      ctx.lineTo(len * 0.26, -h * 0.32);
      ctx.stroke();
      // Windshield frame & subtle glass
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(len * 0.16, -h * 1.18);
      ctx.lineTo(len * 0.26, -h * 0.32);
      ctx.stroke();

      // Rear-mounted full spare tire
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-len * 0.56, -h * 0.54, 11, 25, 3);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-len * 0.54, -h * 0.44, 7, 15);

      // Metallic sculpted body with wheel fender flares
      this.drawMetallicPanel(ctx, this.vehicle.bodyColor, -h * 0.46, h * 0.4);
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, h * 0.38);
      ctx.lineTo(-len * 0.48, -h * 0.4);
      ctx.lineTo(-len * 0.18, -h * 0.4);
      ctx.lineTo(-len * 0.14, -h * 0.14);
      ctx.lineTo(len * 0.16, -h * 0.14);
      ctx.lineTo(len * 0.2, -h * 0.45);
      ctx.lineTo(len * 0.48, -h * 0.32);
      ctx.lineTo(len * 0.5, h * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Hood vents, stripe & front steel bumper
      ctx.fillStyle = this.vehicle.stripeColor;
      ctx.fillRect(-len * 0.44, 0, len * 0.88, 5);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(len * 0.28, -h * 0.42, 12, 3);
      ctx.fillStyle = '#334155';
      ctx.fillRect(len * 0.46, h * 0.16, 8, h * 0.28);
    }

    // Crisp LED headlight & brake taillight
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.roundRect(len * 0.45, -h * 0.18, 6, 7, 2);
    ctx.fill();
    if (this.lastGas) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.moveTo(len * 0.5, -h * 0.18);
      ctx.lineTo(len * 0.5 + 36, -h * 0.55);
      ctx.lineTo(len * 0.5 + 36, h * 0.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = this.lastBrake ? '#FF2E2E' : '#991B1B';
    ctx.fillRect(-len * 0.5, -h * 0.16, 4, 8);
    ctx.restore();

    // Realistic alloy wheels & treaded rubber tires
    [this.rearWheel, this.frontWheel].forEach((w) => {
      this.drawRealisticWheel(
        ctx,
        w.worldX,
        w.worldY,
        this.vehicle.wheelRadius,
        w.rotation,
        this.vehicle.accentColor,
        style
      );
    });
  }
}
