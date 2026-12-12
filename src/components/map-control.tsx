
"use client";

import { useMap } from '@vis.gl/react-google-maps';
import React, { useEffect, useMemo } from 'react';
import { useFleetState, useFleetDispatch, selectMapVehicles } from '@/context/fleet-context';
import { AnimatedVehicleMarker } from '@/components/vehicle/animated-vehicle-marker';
import { RouteSegments } from '@/components/route/route-polyline';
import { AdvancedMarker } from '@vis.gl/react-google-maps';
import { Flag, Play } from 'lucide-react';
import { IncidenciaMarker } from '@/components/incidencias/incidencia-marker';
import { useMapViewport } from '@/hooks/use-map-viewport';

interface MapControlProps {
  side?: 'ida' | 'vuelta';
  miniMapId?: string;
  manualVehicleIds?: number[];
  isMainMap?: boolean;
  isVisible?: boolean;
}

export function MapControl(props: MapControlProps) {
  const { side, miniMapId, manualVehicleIds, isMainMap, isVisible = true } = props;
  const map = useMap();
  const { state } = useFleetState();
  const dispatch = useFleetDispatch();

  const {
    routeGroups,
    selectedSegmentIndex,
    incidencias,
    selectedIncidenciaId,
    isIncidenciasSheetOpen,
    historyVehicle,
    routeDraft,
    createdRoutes,
    activePanel,
  } = state;

  // Load Maps libraries
  useEffect(() => {
    if (!map) return;
    
    const loadLibraries = async () => {
      try {
        await Promise.all([
          google.maps.importLibrary('geometry'),
          google.maps.importLibrary('marker')
        ]);
      } catch (e) {
        console.warn('Google Maps libraries failed to load.', e);
      }
    };
    
    loadLibraries();
  }, [map]);

  // Hook to handle all map viewport logic (pan, zoom, bounds) for Google
  useMapViewport({
    map,
    provider: 'google',
    ...props,
    isVisible
  });

  const mapVehicles = useMemo(
    () => selectMapVehicles(state, miniMapId, manualVehicleIds, isMainMap), 
    [state, miniMapId, manualVehicleIds, isMainMap]
  );

  const halfIndex = Math.ceil(routeGroups.length / 2);
  const displayGroups = side === 'ida' 
    ? routeGroups.slice(0, halfIndex) 
    : side === 'vuelta' 
      ? routeGroups.slice(halfIndex) 
      : routeGroups;

  const firstRecord = displayGroups?.[0]?.records?.[0];
  const lastGroup = displayGroups?.[displayGroups.length - 1];
  const lastRecord = lastGroup?.records?.[lastGroup.records.length - 1];

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (!routeDraft?.isDrawing || activePanel !== 'routes' || historyVehicle || isIncidenciasSheetOpen || !event.latLng) return;
      dispatch({ type: 'ADD_ROUTE_DRAFT_POINT', payload: { id: crypto.randomUUID(), lat: event.latLng.lat(), lng: event.latLng.lng() } });
    });
    return () => listener.remove();
  }, [activePanel, dispatch, historyVehicle, isIncidenciasSheetOpen, map, routeDraft?.isDrawing]);

  useEffect(() => {
    if (!map) return;
    const polylines: google.maps.Polyline[] = [];
    const markers: google.maps.Marker[] = [];
    const routeLayers = [
      ...createdRoutes.filter((route) => route.isVisible).map((route) => ({ id: route.id, name: route.name, points: route.points, color: '#f59e0b' })),
      ...(routeDraft ? [{ id: 'route-draft', name: routeDraft.name || 'Ruta en edición', points: routeDraft.points, color: '#38bdf8' }] : []),
    ];

    routeLayers.forEach((route) => {
      if (route.points.length > 1) {
        polylines.push(new google.maps.Polyline({
          map,
          path: route.points.map(({ lat, lng }) => ({ lat, lng })),
          strokeColor: route.color,
          strokeOpacity: 0.95,
          strokeWeight: 5,
          zIndex: 6,
        }));
      }

      route.points.forEach((point, index) => {
        const color = point.role === 'start' ? '#22c55e' : point.role === 'end' ? '#ef4444' : route.color;
        markers.push(new google.maps.Marker({
          map,
          position: { lat: point.lat, lng: point.lng },
          title: `${route.name} · ${point.role}`,
          label: point.role === 'start' ? 'S' : point.role === 'end' ? 'E' : String(index),
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: color, fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 2 },
          zIndex: 7,
        }));
      });
    });

    return () => {
      polylines.forEach((polyline) => polyline.setMap(null));
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [createdRoutes, map, routeDraft]);

  if (!map) return null;

  return (
    <>
      {mapVehicles.map((vehicle, index) => (
        <AnimatedVehicleMarker
          key={vehicle.id_vehiculo}
          vehicle={vehicle}
          index={index}
          showPopup={isMainMap && !miniMapId}
        />
      ))}

      <RouteSegments side={side} isMainMap={isMainMap} />
      
      {historyVehicle && firstRecord && lastRecord && selectedSegmentIndex === null && !isIncidenciasSheetOpen && (
        <>
          <AdvancedMarker
            position={{ lat: firstRecord.lat, lng: firstRecord.lng }}
            zIndex={4}
          >
            <div className="flex flex-col items-center">
              <div className="bg-card/90 backdrop-blur-sm text-foreground text-xs font-semibold px-2 py-1 rounded-md shadow-md mb-1 whitespace-nowrap">
                {side === 'vuelta' ? 'Inicia Vuelta' : 'Start'}
              </div>
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shadow-lg border-2 border-card"
                style={{ backgroundColor: '#00CC33' }}
              >
                <Play className="w-4 h-4 text-white fill-white" />
              </div>
            </div>
          </AdvancedMarker>

          <AdvancedMarker
            position={{ lat: lastRecord.lat, lng: lastRecord.lng }}
            zIndex={4}
          >
            <div className="flex flex-col items-center">
              <div className="bg-card/90 backdrop-blur-sm text-foreground text-xs font-semibold px-2 py-1 rounded-md shadow-md mb-1 whitespace-nowrap">
                {side === 'ida' ? 'Fin Ida' : 'Finish'}
              </div>
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shadow-lg border-2 border-card bg-destructive"
              >
                <Flag className="w-4 h-4 text-white" />
              </div>
            </div>
          </AdvancedMarker>
        </>
      )}

      {/* Incidencia Markers */}
      {isIncidenciasSheetOpen && incidencias.map((inc) => (
        <IncidenciaMarker
          key={inc.id}
          incidencia={inc}
          isSelected={selectedIncidenciaId === inc.id}
          onClick={() => dispatch({ type: 'SELECT_INCIDENCIA', payload: inc.id })}
        />
      ))}
    </>
  );
}
