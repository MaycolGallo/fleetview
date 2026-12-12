'use client';

import { useMemo } from 'react';
import { CircleDot, Eye, EyeOff, Flag, MapPin, MousePointer2, Route, Trash2, Undo2, X } from 'lucide-react';
import { useFleetDispatch, useFleetState } from '@/context/fleet-context';
import { toPostgisLineString, orderRoutePoints } from '@/lib/route-geometry';
import type { RoutePointRole } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

const roleLabels: Record<RoutePointRole, string> = {
  start: 'Inicio',
  waypoint: 'Punto intermedio',
  end: 'Destino',
};

export function RouteCreatorPanel() {
  const { state } = useFleetState();
  const dispatch = useFleetDispatch();
  const { routeDraft, createdRoutes } = state;
  const draftPoints = routeDraft?.points ?? [];
  const orderedDraftPoints = useMemo(() => orderRoutePoints(draftPoints), [draftPoints]);
  const draftLineString = orderedDraftPoints.length > 1 ? toPostgisLineString(orderedDraftPoints) : '';
  const canSaveDraft = Boolean(
    routeDraft?.name.trim() &&
    orderedDraftPoints.some((point) => point.role === 'start') &&
    orderedDraftPoints.some((point) => point.role === 'end'),
  );

  const startDraft = () => dispatch({ type: 'START_ROUTE_DRAFT', payload: { name: `Ruta ${createdRoutes.length + 1}` } });

  const saveDraft = () => {
    if (!routeDraft || !canSaveDraft) return;
    const points = orderRoutePoints(routeDraft.points);
    dispatch({
      type: 'SAVE_CREATED_ROUTE',
      payload: {
        id: crypto.randomUUID(),
        name: routeDraft.name.trim(),
        points,
        lineString: toPostgisLineString(points),
        isVisible: true,
      },
    });
  };

  return (
    <section className="flex h-full flex-col overflow-hidden">
      <header className="flex items-start gap-3 border-b p-4">
        <div className="rounded-lg bg-primary/10 p-2 text-primary"><Route className="size-5" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">Creador de rutas</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Dibuja un recorrido por puntos directamente en el mapa.</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {!routeDraft ? (
          <div className="flex flex-col gap-3">
            <Button className="w-full" onClick={startDraft}>
              <MapPin data-icon="inline-start" /> Crear una ruta
            </Button>
            <p className="text-sm leading-relaxed text-muted-foreground">Elige el inicio, agrega puntos intermedios y marca el destino. La geometría se muestra como WKT compatible con PostGIS.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="route-name">Nombre de ruta</Label>
              <Input id="route-name" value={routeDraft.name} maxLength={80} onChange={(event) => dispatch({ type: 'UPDATE_ROUTE_DRAFT_NAME', payload: event.target.value })} placeholder="Ruta de reparto" />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="route-point-role">Siguiente punto en el mapa</Label>
              <Select value={routeDraft.placementMode} onValueChange={(value) => dispatch({ type: 'SET_ROUTE_POINT_MODE', payload: value as RoutePointRole })}>
                <SelectTrigger id="route-point-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="start">Inicio</SelectItem>
                  <SelectItem value="waypoint">Punto intermedio</SelectItem>
                  <SelectItem value="end">Destino</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg border bg-muted/40 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <MousePointer2 className="size-4 text-primary" aria-hidden="true" />
                  {routeDraft.isDrawing ? 'Haz clic en el mapa para agregar el punto' : 'Colocación de puntos pausada'}
                </div>
                <Button variant="outline" size="sm" onClick={() => dispatch({ type: 'SET_ROUTE_DRAFT_DRAWING', payload: !routeDraft.isDrawing })}>
                  {routeDraft.isDrawing ? 'Pausar' : 'Continuar'}
                </Button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Al volver a seleccionar Inicio o Destino, se reemplaza el punto anterior de ese tipo.</p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label>Puntos del recorrido</Label>
                <span className="text-xs text-muted-foreground">{draftPoints.length} puntos</span>
              </div>
              {orderedDraftPoints.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Aún no hay puntos. Elige Inicio y marca una ubicación en el mapa.</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {orderedDraftPoints.map((point, index) => (
                    <li key={point.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        {point.role === 'start' ? <MapPin className="size-4" aria-hidden="true" /> : point.role === 'end' ? <Flag className="size-4" aria-hidden="true" /> : <CircleDot className="size-4" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{point.role === 'waypoint' ? `${roleLabels[point.role]} ${index}` : roleLabels[point.role]}</p>
                        <p className="truncate font-mono text-xs text-muted-foreground">{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</p>
                      </div>
                      <Button variant="ghost" size="icon" title={`Quitar ${roleLabels[point.role].toLowerCase()}`} aria-label={`Quitar ${roleLabels[point.role].toLowerCase()}`} onClick={() => dispatch({ type: 'REMOVE_ROUTE_DRAFT_POINT', payload: point.id })}>
                        <X />
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
              {routeDraft.lastAddedPointId && <Button variant="ghost" size="sm" className="self-start" onClick={() => dispatch({ type: 'REMOVE_ROUTE_DRAFT_POINT', payload: routeDraft.lastAddedPointId! })}><Undo2 data-icon="inline-start" /> Deshacer último punto</Button>}
            </div>

            <div className="flex flex-col gap-2">
              <Label>Geometría PostGIS (WKT)</Label>
              <pre className="max-h-28 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">{draftLineString || 'LINESTRING(…) — agrega inicio y destino para generar la geometría'}</pre>
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" disabled={!canSaveDraft} onClick={saveDraft}>Guardar ruta</Button>
              <Button variant="outline" onClick={() => dispatch({ type: 'CANCEL_ROUTE_DRAFT' })}>Cancelar</Button>
            </div>
          </div>
        )}

        {createdRoutes.length > 0 && (
          <div className="mt-6 flex flex-col gap-3">
            <Separator />
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Rutas creadas</h3>
              <span className="text-xs text-muted-foreground">{createdRoutes.length}</span>
            </div>
            {createdRoutes.map((route) => (
              <article key={route.id} className="flex flex-col gap-2 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <Route className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <h4 className="min-w-0 flex-1 truncate text-sm font-medium">{route.name}</h4>
                  <Button variant="ghost" size="icon" title={route.isVisible ? 'Ocultar ruta del mapa' : 'Mostrar ruta en el mapa'} aria-label={route.isVisible ? `Ocultar ${route.name}` : `Mostrar ${route.name}`} onClick={() => dispatch({ type: 'TOGGLE_CREATED_ROUTE', payload: route.id })}>
                    {route.isVisible ? <Eye /> : <EyeOff />}
                  </Button>
                  <Button variant="ghost" size="icon" title={`Eliminar ${route.name}`} aria-label={`Eliminar ${route.name}`} onClick={() => dispatch({ type: 'REMOVE_CREATED_ROUTE', payload: route.id })}><Trash2 /></Button>
                </div>
                <p className="text-xs text-muted-foreground">{route.points.length} puntos</p>
                <pre className="max-h-20 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px] leading-relaxed text-foreground">{route.lineString}</pre>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
