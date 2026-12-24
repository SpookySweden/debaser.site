import type { Camera } from './universe';

type Vec = { readonly x: number; readonly y: number; readonly z: number };
/** Which way on the screen (an oval's lean: across, down) a short step along `way` goes, for a thing far off in direction `at`. */
export function leanOnScreen(camera: Pick<Camera, 'fx' | 'fy' | 'fz' | 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz'>, at: Vec, way: Vec): number {
  const on = (v: Vec, x: number, y: number, z: number): number => v.x * x + v.y * y + v.z * z;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = camera;
  const [depth, deeper] = [on(at, fx, fy, fz), on(way, fx, fy, fz)];
  return Math.atan2(-(on(way, ux, uy, uz) * depth - on(at, ux, uy, uz) * deeper), on(way, rx, ry, rz) * depth - on(at, rx, ry, rz) * deeper);
}
