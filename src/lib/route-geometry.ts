import type { RoutePoint } from '@/lib/types';

export function toPostgisLineString(points: RoutePoint[]): string {
  return `LINESTRING(${points.map(({ lat, lng }) => `${lng.toFixed(6)} ${lat.toFixed(6)}`).join(', ')})`;
}

export function orderRoutePoints(points: RoutePoint[]): RoutePoint[] {
  return [...points].sort((left, right) => {
    const rank = { start: 0, waypoint: 1, end: 2 } as const;
    return rank[left.role] - rank[right.role];
  });
}
