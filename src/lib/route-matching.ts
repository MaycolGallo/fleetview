import type { CreatedRoute, RoutePoint, Vehicle } from '@/lib/types';

const EARTH_RADIUS_METERS = 6_371_000;

export interface RouteMatch {
  route: CreatedRoute;
  isOnRoute: boolean;
  distanceToRouteMeters: number;
  progressMeters: number;
  routeLengthMeters: number;
  progressPercent: number;
}

function haversineDistanceMeters(start: RoutePoint, end: RoutePoint): number {
  const radians = Math.PI / 180;
  const lat1 = start.lat * radians;
  const lat2 = end.lat * radians;
  const deltaLat = (end.lat - start.lat) * radians;
  const deltaLng = (end.lng - start.lng) * radians;
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function projectToSegmentMeters(
  vehicle: Pick<Vehicle, 'lat' | 'lng'>,
  start: RoutePoint,
  end: RoutePoint,
): { distanceMeters: number; segmentFraction: number } {
  const radians = Math.PI / 180;
  const referenceLat = vehicle.lat * radians;
  const metersPerDegreeLat = EARTH_RADIUS_METERS * radians;
  const metersPerDegreeLng = metersPerDegreeLat * Math.cos(referenceLat);
  const toLocal = (point: Pick<RoutePoint, 'lat' | 'lng'>) => ({
    x: (point.lng - vehicle.lng) * metersPerDegreeLng,
    y: (point.lat - vehicle.lat) * metersPerDegreeLat,
  });

  const a = toLocal(start);
  const b = toLocal(end);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const segmentFraction = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / lengthSquared));
  const nearestX = a.x + segmentFraction * dx;
  const nearestY = a.y + segmentFraction * dy;

  return {
    distanceMeters: Math.hypot(nearestX, nearestY),
    segmentFraction,
  };
}

export function matchVehicleToRoutes(
  vehicle: Pick<Vehicle, 'lat' | 'lng'>,
  routes: CreatedRoute[],
  toleranceMeters = 40,
): RouteMatch | null {
  if (!Number.isFinite(vehicle.lat) || !Number.isFinite(vehicle.lng)) return null;

  let closestMatch: RouteMatch | null = null;

  for (const route of routes) {
    const points = route.points.filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
    if (points.length < 2) continue;

    let routeLengthMeters = 0;
    let progressBeforeSegmentMeters = 0;
    let nearestDistanceMeters = Number.POSITIVE_INFINITY;
    let nearestProgressMeters = 0;

    for (let index = 0; index < points.length - 1; index += 1) {
      const start = points[index];
      const end = points[index + 1];
      const segmentLengthMeters = haversineDistanceMeters(start, end);
      const projection = projectToSegmentMeters(vehicle, start, end);
      const progressOnSegmentMeters = segmentLengthMeters * projection.segmentFraction;

      if (projection.distanceMeters < nearestDistanceMeters) {
        nearestDistanceMeters = projection.distanceMeters;
        nearestProgressMeters = progressBeforeSegmentMeters + progressOnSegmentMeters;
      }

      progressBeforeSegmentMeters += segmentLengthMeters;
      routeLengthMeters += segmentLengthMeters;
    }

    if (routeLengthMeters === 0 || !Number.isFinite(nearestDistanceMeters)) continue;

    const match: RouteMatch = {
      route,
      isOnRoute: nearestDistanceMeters <= toleranceMeters,
      distanceToRouteMeters: nearestDistanceMeters,
      progressMeters: nearestProgressMeters,
      routeLengthMeters,
      progressPercent: Math.max(0, Math.min(100, (nearestProgressMeters / routeLengthMeters) * 100)),
    };

    if (!closestMatch || match.distanceToRouteMeters < closestMatch.distanceToRouteMeters) {
      closestMatch = match;
    }
  }

  return closestMatch;
}
