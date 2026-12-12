import { characterParticleMinMaxCurve as curve, characterParticleNormalize } from './characterSpineParticleMath';
import { inverseTransformPoint } from './characterSpineEffectMesh';
type Curve = Parameters<typeof curve>[0];
type Vector = { x: number; y: number; z: number };
type MovingParticle = { position: Vector; velocity: Vector; animatedVelocity: Vector };
export type CharacterStaticParticlePhysicsSource = {
  forcePath: string; colliderPath: string; forceId: string; colliderId: string;
  gravity: Curve; range: number; multiplier: number;
  offset: {x: number; y: number}; size: {x: number; y: number};
  radiusScale: number; dampen: number;
};
const f = Math.fround;
const channels = ['x', 'y', 'z'] as const;

export type CharacterSpineWorldParticleCollision = {
  readonly colliderPath: string;
  setFrame(matrix: ArrayLike<number>, active: boolean): void;
  collide(particle: { position: Vector }, previous: Vector, size: number): boolean;
};

// Both simulation spaces use the same expanded-circle 2D cast. The slop,
// inset and initial-overlap correction are expressed in world units.
export function characterParticleCircleKillContact(position: Vector, previous: Vector,
  centerX: number, centerY: number, radius: number, unitScale: number): boolean {
  const dx = position.x - previous.x, dy = position.y - previous.y;
  const x = previous.x - centerX, y = previous.y - centerY;
  const distance = Math.hypot(x, y), speed = dx * dx + dy * dy;
  if (speed === 0) return false;
  const approach = x * dx + y * dy;
  const castTolerance = .014;
  const penetration = (radius - distance) * unitScale;
  if (penetration > castTolerance) {
    const correction = Math.min(.2, .2 * (penetration - .005)) / unitScale;
    const nx = distance ? x / distance : -dx / Math.sqrt(speed);
    const ny = distance ? y / distance : -dy / Math.sqrt(speed);
    position.x = f(previous.x + nx * correction);
    position.y = f(previous.y + ny * correction);
    position.z = previous.z;
  } else {
    const castRadius = Math.max(0, radius - castTolerance / unitScale);
    const discriminant = approach * approach - speed * (distance * distance - castRadius * castRadius);
    if (approach >= 0 || discriminant < 0 || (-approach - Math.sqrt(discriminant)) > speed) return false;
    const inset = Math.max(0, radius - .013 / unitScale);
    const inner = approach * approach - speed * (distance * distance - inset * inset);
    const contact = (-approach - Math.sqrt(inner)) / speed;
    for (const axis of channels) position[axis] = f(previous[axis] + (position[axis] - previous[axis]) * contact);
  }
  return true;
}

export class CharacterSpineWorldParticleCircleCollision implements CharacterSpineWorldParticleCollision {
  private circle?: { x: number; y: number; radius: number };
  constructor(readonly colliderPath: string, private readonly radius: number, private readonly radiusScale: number) {}
  setFrame(matrix: ArrayLike<number>, active: boolean): void {
    if (!active) { this.circle = undefined; return; }
    const sx = Math.hypot(matrix[0], matrix[1]), sy = Math.hypot(matrix[4], matrix[5]);
    if (matrix.length !== 16 || !Array.from(matrix).every(Number.isFinite) || !(sx > 0) || !(sy > 0)
      || Math.abs(matrix[2]) > sx * 1e-5 || Math.abs(matrix[6]) > sy * 1e-5
      || Math.abs(matrix[0] * matrix[4] + matrix[1] * matrix[5]) > sx * sy * 1e-5)
      throw new Error('World particle circle requires orthogonal XY axes');
    // Unity keeps the CircleCollider2D circular under nonuniform XY scaling.
    this.circle = { x: matrix[12], y: matrix[13], radius: this.radius * Math.max(sx, sy) };
  }
  collide(particle: { position: Vector }, previous: Vector, size: number): boolean {
    const circle = this.circle;
    return !!circle && characterParticleCircleKillContact(particle.position, previous, circle.x, circle.y,
      circle.radius + size * this.radiusScale * .5, 1);
  }
}
type WorldBoxFrame = {
  x: number; y: number; halfX: number; halfY: number;
  ux: number; uy: number; vx: number; vy: number;
};

/** Sweeps a World particle's collision radius against the authored planar BoxCollider2D. */
export class CharacterSpineWorldParticleBoxCollision implements CharacterSpineWorldParticleCollision {
  private box?: WorldBoxFrame;

  constructor(readonly colliderPath: string, private readonly sizeX: number,
    private readonly sizeY: number, private readonly radiusScale: number) {}

  setFrame(matrix: ArrayLike<number>, active: boolean): void {
    if (!active) { this.box = undefined; return; }
    const sx = Math.hypot(matrix[0], matrix[1]), sy = Math.hypot(matrix[4], matrix[5]);
    if (matrix.length !== 16 || !Array.from(matrix).every(Number.isFinite) || !(sx > 0) || !(sy > 0)
      || Math.abs(matrix[2]) > sx * 1e-5 || Math.abs(matrix[6]) > sy * 1e-5
      || Math.abs(matrix[0] * matrix[4] + matrix[1] * matrix[5]) > sx * sy * 1e-5)
      throw new Error('World particle box requires an orthogonal XY plane');
    this.box = {x: matrix[12], y: matrix[13], halfX: this.sizeX * .5 * sx, halfY: this.sizeY * .5 * sy,
      ux: matrix[0] / sx, uy: matrix[1] / sx, vx: matrix[4] / sy, vy: matrix[5] / sy};
  }

  collide(particle: {position: Vector}, previous: Vector, size: number): boolean {
    const box = this.box;
    if (!box) return false;
    const {x, y, halfX, halfY, ux, uy, vx, vy} = box;
    const position = particle.position;
    const relX = previous.x - x, relY = previous.y - y;
    const x0 = relX * ux + relY * uy, y0 = relX * vx + relY * vy;
    const wx = position.x - previous.x, wy = position.y - previous.y;
    const dx = wx * ux + wy * uy, dy = wx * vx + wy * vy;
    const speed = dx * dx + dy * dy;
    if (speed === 0) return false;
    const radius = size * this.radiusScale * .5;
    const outsideX = x0 - Math.max(-halfX, Math.min(halfX, x0));
    const outsideY = y0 - Math.max(-halfY, Math.min(halfY, y0));
    const distance = Math.hypot(outsideX, outsideY);
    const edgeX = halfX - Math.abs(x0), edgeY = halfY - Math.abs(y0);
    const penetration = radius - (distance || -Math.min(edgeX, edgeY));
    if (penetration > .014) {
      const correction = Math.min(.2, .2 * (penetration - .005));
      const nx = distance ? outsideX / distance : edgeX <= edgeY ? (Math.sign(x0) || -Math.sign(dx) || 1) : 0;
      const ny = distance ? outsideY / distance : edgeY < edgeX ? (Math.sign(y0) || -Math.sign(dy) || 1) : 0;
      position.x = f(previous.x + (ux * nx + vx * ny) * correction);
      position.y = f(previous.y + (uy * nx + vy * ny) * correction);
      position.z = previous.z;
      return true;
    }

    // The expanded rectangle consists of four straight sides and four quarter-circle corners.
    const cast = (expansion: number): number => {
      let fraction = Infinity;
      for (const sign of [-1, 1]) {
        if (sign * dx < 0) {
          const t = (sign * (halfX + expansion) - x0) / dx;
          if (t >= 0 && t <= 1 && Math.abs(y0 + dy * t) <= halfY) fraction = Math.min(fraction, t);
        }
        if (sign * dy < 0) {
          const t = (sign * (halfY + expansion) - y0) / dy;
          if (t >= 0 && t <= 1 && Math.abs(x0 + dx * t) <= halfX) fraction = Math.min(fraction, t);
        }
        for (const corner of [-1, 1]) {
          const fromX = x0 - sign * halfX, fromY = y0 - corner * halfY;
          const approach = fromX * dx + fromY * dy;
          const discriminant = approach * approach - speed * (fromX * fromX + fromY * fromY - expansion * expansion);
          if (approach >= 0 || discriminant < 0) continue;
          const t = (-approach - Math.sqrt(discriminant)) / speed;
          if (t >= 0 && t <= 1 && sign * (fromX + dx * t) >= 0 && corner * (fromY + dy * t) >= 0)
            fraction = Math.min(fraction, t);
        }
      }
      return fraction;
    };
    const hit = cast(Math.max(0, radius - .014));
    if (!Number.isFinite(hit)) return false;
    const contact = Math.min(hit, cast(Math.max(0, radius - .013)));
    for (const axis of channels) position[axis] = f(previous[axis] + (position[axis] - previous[axis]) * contact);
    return true;
  }
}

/** Original static Sphere gravity plus the source's vertical CapsuleCollider2D.
 * Both activation states are supplied by the same source pose as the particles. */
export class CharacterSpineStaticParticlePhysics {
  private force?: Float32Array;
  private collider?: Float32Array;
  constructor(readonly source: CharacterStaticParticlePhysicsSource) {
    if (![0,1].includes(source.gravity.minMaxState) || !(source.range>0) || !(source.multiplier>=0)
      || !(source.size.x>0) || !(source.size.y>=source.size.x) || source.offset.x!==0
      || !(source.radiusScale>0) || !(source.dampen>=0&&source.dampen<=1))
      throw new Error('Unsupported original static particle physics');
  }
  setFrame(force: Float32Array, forceActive: boolean, collider: Float32Array, colliderActive: boolean): void {
    this.force=forceActive?force:undefined;this.collider=colliderActive?collider:undefined;
  }
  applyForce(particle: MovingParticle, dt: number): void {
    const m=this.force;if(!m||dt<=0)return;
    const p=particle.position,local=inverseTransformPoint(m,[p.x,p.y,p.z]);if(!local)return;
    const radius=f(Math.hypot(...local));if(radius>this.source.range)return;
    const offset={x:f(m[12]-p.x),y:f(m[13]-p.y),z:f(m[14]-p.z)};
    if(offset.x*offset.x+offset.y*offset.y+offset.z*offset.z<=1e-12)return;
    const normal=characterParticleNormalize(offset),amount=f(f(curve(this.source.gravity,f(radius/this.source.range))*this.source.multiplier)*f(30*dt));
    for(const axis of channels)particle.velocity[axis]=f(particle.velocity[axis]+f(normal[axis]*amount));
  }
  collide(particle: MovingParticle, previous: Vector, size: number, dt: number): boolean {
    const m=this.collider;if(!m||dt<=0)return false;
    const sx=Math.hypot(m[0],m[1]),sy=Math.hypot(m[4],m[5]);
    if(!(sx>0)||Math.abs(sx-sy)>sx*1e-5||Math.abs(m[1])>sx*1e-5||Math.abs(m[4])>sy*1e-5)
      throw new Error('Unsupported static CapsuleCollider2D transform');
    const centerX=m[12],centerY=m[13]+m[5]*this.source.offset.y;
    const half=(this.source.size.y-this.source.size.x)*.5*sy;
    const lower=centerY-half,upper=centerY+half;
    const radius=this.source.size.x*.5*sx+size*this.source.radiusScale*.5;
    const nearestY=Math.max(lower,Math.min(upper,previous.y)),dx=previous.x-centerX,dy=previous.y-nearestY,distance=Math.hypot(dx,dy);
    const total={x:f(particle.velocity.x+particle.animatedVelocity.x),y:f(particle.velocity.y+particle.animatedVelocity.y),z:f(particle.velocity.z+particle.animatedVelocity.z)};
    let normal:{x:number;y:number},contactTime=0;const point={...previous};
    if(radius-distance>.014){
      const speed=Math.hypot(total.x,total.y);normal=distance?{x:dx/distance,y:dy/distance}:speed?{x:-total.x/speed,y:-total.y/speed}:{x:-1,y:0};
      const correction=Math.min(.2,.2*(radius-distance-.005));point.x=f(point.x+normal.x*correction);point.y=f(point.y+normal.y*correction);
    }else{
      const vx=particle.position.x-previous.x,vy=particle.position.y-previous.y;
      const toleranceRadius=radius-.014;let fraction=Infinity,hitY=nearestY;
      // Capsule side and the two circular caps, using the original expanded radius.
      if(vx!==0)for(const side of [-1,1]){const t=(centerX+side*toleranceRadius-previous.x)/vx,y=previous.y+vy*t;if(t>=0&&t<=1&&y>=lower&&y<=upper&&t<fraction){fraction=t;hitY=y;}}
      for(const y of [lower,upper]){const x=previous.x-centerX,dy=previous.y-y,a=vx*vx+vy*vy,b=x*vx+dy*vy,c=x*x+dy*dy-toleranceRadius*toleranceRadius,d=b*b-a*c;
        if(a>0&&b<0&&d>=0){const t=(-b-Math.sqrt(d))/a,atY=previous.y+vy*t;if(t>=0&&t<=1&&(y===lower?atY<=lower:atY>=upper)&&t<fraction){fraction=t;hitY=y;}}}
      if(!Number.isFinite(fraction))return false;
      const atX=previous.x+vx*fraction,atY=previous.y+vy*fraction,nx=atX-centerX,ny=atY-hitY,n=Math.hypot(nx,ny);normal={x:nx/n,y:ny/n};
      const inset=radius-.013;point.x=f(centerX+normal.x*inset);point.y=f(hitY+normal.y*inset);contactTime=dt*fraction;
    }
    const into=total.x*normal.x+total.y*normal.y;
    const factor=1-this.source.dampen;
    const response={x:f((total.x-Math.min(0,into)*normal.x)*factor),y:f((total.y-Math.min(0,into)*normal.y)*factor),z:f(total.z*factor)};
    for(const axis of channels){particle.position[axis]=f(point[axis]+f(response[axis]*f(dt-contactTime)));particle.velocity[axis]=f(response[axis]-particle.animatedVelocity[axis]);}
    return true;
  }
}
