'use client';

import { useMemo } from 'react';
import { MapPin, Route as RouteIcon } from 'lucide-react';
import { useFleetState } from '@/context/fleet-context';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { Vehicle } from '@/lib/types';
import { matchVehicleToRoutes } from '@/lib/route-matching';

function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

export function VehicleRouteMatch({ vehicle, compact = false }: { vehicle: Vehicle; compact?: boolean }) {
  const { state } = useFleetState();
  const match = useMemo(
    () => matchVehicleToRoutes(vehicle, state.createdRoutes),
    [vehicle.lat, vehicle.lng, state.createdRoutes],
  );

  if (!match) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground">
        <RouteIcon className="size-4 shrink-0" aria-hidden="true" />
        <span>No hay rutas guardadas para comparar.</span>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-2 rounded-md border bg-muted/20 p-3" aria-label="Coincidencia con ruta">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <RouteIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate text-sm font-medium">{match.route.name}</span>
        </div>
        <Badge variant={match.isOnRoute ? 'default' : 'outline'} className="shrink-0">
          {match.isOnRoute ? 'En ruta' : 'Fuera de ruta'}
        </Badge>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <MapPin className="size-3" aria-hidden="true" />
          {match.isOnRoute ? 'Distancia a la ruta' : 'Desvío a ruta'}
        </span>
        <span className="font-medium text-foreground">{formatDistance(match.distanceToRouteMeters)}</span>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Progreso estimado</span>
        <span className="font-medium text-foreground">
          {compact
            ? `${Math.round(match.progressPercent)}%`
            : `${formatDistance(match.progressMeters)} / ${formatDistance(match.routeLengthMeters)} (${Math.round(match.progressPercent)}%)`}
        </span>
      </div>
      {!compact && <Progress value={match.progressPercent} aria-label={`Progreso estimado de ${Math.round(match.progressPercent)} por ciento`} />}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {match.isOnRoute
          ? 'La posición está dentro de la tolerancia de 40 m.'
          : 'El progreso se estima desde el punto más cercano de la ruta.'}
      </p>
    </section>
  );
}
