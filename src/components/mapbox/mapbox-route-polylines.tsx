
'use client';

import React, { useMemo } from 'react';
import { Source, Layer } from 'react-map-gl';
import { useFleetState } from '@/context/fleet-context';
import type { FeatureCollection } from 'geojson';

interface MapboxRoutePolylinesProps {
  side?: 'ida' | 'vuelta';
}

/**
 * Manages GeoJSON generation and Layer rendering for Mapbox GL tactical routes.
 */
export function MapboxRoutePolylines({ side }: MapboxRoutePolylinesProps) {
  const { state } = useFleetState();
  const { routeGroups, incidencias, isIncidenciasSheetOpen, historyVehicle, despachoBaseRoute, routeDraft, createdRoutes } = state;

  // History Path GeoJSON
  const routeGeoJSON = useMemo((): FeatureCollection | null => {
      if (!historyVehicle || isIncidenciasSheetOpen) return null;
      
      const halfIndex = Math.ceil(routeGroups.length / 2);
      const displayGroups = side === 'ida' ? routeGroups.slice(0, halfIndex) : side === 'vuelta' ? routeGroups.slice(halfIndex) : routeGroups;

      return {
          type: 'FeatureCollection',
          features: displayGroups.filter(g => g.id_estado === 6).map(g => ({
              type: 'Feature',
              properties: { color: g.color },
              geometry: {
                  type: 'LineString',
                  coordinates: g.records.map(r => [r.lng, r.lat])
              }
          }))
      };
  }, [routeGroups, side, historyVehicle, isIncidenciasSheetOpen]);

  // Despacho Base Route GeoJSON
  const despachoRouteGeoJSON = useMemo((): FeatureCollection | null => {
      if (!side || historyVehicle || isIncidenciasSheetOpen || !despachoBaseRoute.length) return null;
      const half = Math.ceil(despachoBaseRoute.length / 2);
      const points = side === 'ida' ? despachoBaseRoute.slice(0, half) : despachoBaseRoute.slice(half - 1);
      return {
          type: 'FeatureCollection',
          features: [{
              type: 'Feature',
              properties: { color: side === 'vuelta' ? '#3B82F6' : '#22C55E' },
              geometry: {
                  type: 'LineString',
                  coordinates: points.map(p => [p.lng, p.lat])
              }
          }]
      };
  }, [despachoBaseRoute, side, historyVehicle, isIncidenciasSheetOpen]);

  // Incidents Path GeoJSON
  const incidenciasGeoJSON = useMemo((): FeatureCollection | null => {
      if (!isIncidenciasSheetOpen || incidencias.length < 2) return null;
      return {
          type: 'FeatureCollection',
          features: [{
              type: 'Feature',
              properties: {},
              geometry: {
                  type: 'LineString',
                  coordinates: incidencias.map(i => [i.lng, i.lat])
              }
          }]
      };
  }, [incidencias, isIncidenciasSheetOpen]);

  const createdRouteGeoJSON = useMemo((): FeatureCollection | null => {
      const features: FeatureCollection['features'] = [];
      const routes = [
          ...createdRoutes.filter((route) => route.isVisible).map((route) => ({ id: route.id, name: route.name, points: route.points, color: '#f59e0b' })),
          ...(routeDraft ? [{ id: 'route-draft', name: routeDraft.name || 'Ruta en edición', points: routeDraft.points, color: '#38bdf8' }] : []),
      ];

      routes.forEach((route) => {
          if (route.points.length > 1) {
              features.push({
                  type: 'Feature',
                  properties: { color: route.color, role: 'route' },
                  geometry: { type: 'LineString', coordinates: route.points.map((point) => [point.lng, point.lat]) },
              });
          }
          route.points.forEach((point, index) => {
              features.push({
                  type: 'Feature',
                  properties: { role: point.role, label: point.role === 'start' ? 'S' : point.role === 'end' ? 'E' : String(index), color: point.role === 'start' ? '#22c55e' : point.role === 'end' ? '#ef4444' : route.color },
                  geometry: { type: 'Point', coordinates: [point.lng, point.lat] },
              });
          });
      });

      return features.length ? { type: 'FeatureCollection', features } : null;
  }, [createdRoutes, routeDraft]);

  return (
    <>
        {routeGeoJSON && (
           <Source type="geojson" data={routeGeoJSON}>
             <Layer 
               id="route-history" 
               type="line" 
               paint={{ 
                 'line-color': ['get', 'color'], 
                 'line-width': 6,
                 'line-opacity': 0.8
               }} 
               layout={{ 'line-cap': 'round', 'line-join': 'round' }}
             />
           </Source>
        )}

        {despachoRouteGeoJSON && (
            <Source type="geojson" data={despachoRouteGeoJSON}>
                <Layer 
                    id="despacho-base-route" 
                    type="line" 
                    paint={{ 
                        'line-color': ['get', 'color'], 
                        'line-width': 5,
                        'line-opacity': 0.4,
                        'line-dasharray': [2, 2]
                    }} 
                />
            </Source>
        )}

        {createdRouteGeoJSON && (
          <Source id="created-routes" type="geojson" data={createdRouteGeoJSON}>
            <Layer id="created-route-lines" type="line" filter={['==', ['get', 'role'], 'route']} paint={{ 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 0.95 }} layout={{ 'line-cap': 'round', 'line-join': 'round' }} />
            <Layer id="created-route-points" type="circle" filter={['!=', ['get', 'role'], 'route']} paint={{ 'circle-radius': 7, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }} />
            <Layer id="created-route-labels" type="symbol" filter={['!=', ['get', 'role'], 'route']} layout={{ 'text-field': ['get', 'label'], 'text-offset': [0, 1.3], 'text-size': 12, 'text-allow-overlap': true }} paint={{ 'text-color': '#ffffff', 'text-halo-color': '#111827', 'text-halo-width': 1.5 }} />
          </Source>
        )}

        {incidenciasGeoJSON && (
           <Source type="geojson" data={incidenciasGeoJSON}>

                <Layer 
                    id="incidencias-path" 
                    type="line" 
                    paint={{ 
                        'line-color': '#EF4444', 
                        'line-width': 4,
                        'line-opacity': 0.6,
                        'line-dasharray': [1, 2]
                    }} 
                />
            </Source>
        )}
    </>
  );
}
