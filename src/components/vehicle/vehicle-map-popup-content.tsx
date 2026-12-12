
'use client';

/**
 * @fileOverview Shared tactical UI for vehicle information popups.
 * Optimized with high-legibility Inter cv11 typography and tactical controls.
 */

import React, { useTransition } from 'react';
import type { Vehicle } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { format, fromUnixTime } from 'date-fns';
import { Gauge, Zap, Wifi, Clock, Navigation, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFleetDispatch, useFleetState } from '@/context/fleet-context';
import { VehicleRouteMatch } from '@/components/vehicle/vehicle-route-match';

export function VehicleMapPopupContent({ vehicle }: { vehicle: Vehicle }) {
  const { state } = useFleetState();
  const dispatch = useFleetDispatch();
  const { focusedMiniMapId } = state;
  const [isPending, startTransition] = useTransition();

  const handleResetBounds = (e: React.MouseEvent) => {
    e.stopPropagation();
    startTransition(() => {
        // Reset selection which triggers the viewport hook to refit focused group bounds
        dispatch({ type: 'PAN_TO_VEHICLE', payload: null });
    });
  };

  return (
    <div 
      className="p-1 min-w-[240px] space-y-3 antialiased relative font-sans"
      style={{ fontFeatureSettings: '"cv11", "ss01"' }}
    >
      {/* Tactical Reset Button: Restores group view in Focus Mode */}
      {focusedMiniMapId && (
        <Button 
          variant="ghost" 
          size="icon" 
          className="absolute -top-1 -right-1 h-6 w-6 rounded-full hover:bg-muted text-muted-foreground z-10 transition-colors"
          onClick={handleResetBounds}
          disabled={isPending}
          title="Restaurar vista de grupo"
        >
          {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
        </Button>
      )}

      <div className="flex justify-between items-center border-b border-border/50 pb-2 mb-1 pr-6">
        <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full animate-pulse shadow-sm" style={{ backgroundColor: vehicle.statusColor }} />
            <span className="font-bold text-sm tracking-tight text-foreground">{vehicle.placa}</span>
        </div>
        <Badge variant="outline" className="text-[9px] px-1.5 h-5 font-bold uppercase tracking-wider bg-muted/50 border-primary/20">
          {vehicle.statusName}
        </Badge>
      </div>
      
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        <div className="flex items-center gap-2 text-muted-foreground">
            <Gauge className="w-3.5 h-3.5 text-primary/70" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Velocidad</span>
        </div>
        <div className="text-[11px] font-bold text-right text-foreground">
            {parseFloat(vehicle.velocidad).toFixed(0)} <span className="text-[9px] font-normal text-muted-foreground">km/h</span>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground">
            <Navigation className="w-3.5 h-3.5 text-primary/70" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Odómetro</span>
        </div>
        <div className="text-[11px] font-bold text-right text-nowrap text-foreground">
            {parseFloat(vehicle.odometro).toLocaleString()} <span className="text-[9px] font-normal text-muted-foreground">km</span>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground">
            <Zap className="w-3.5 h-3.5 text-amber-500/80" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Batería</span>
        </div>
        <div className="text-[11px] font-bold text-right text-foreground">
            {vehicle.nivel_bateria_vehicular} <span className="text-[9px] font-normal text-muted-foreground">V</span>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground">
            <Wifi className="w-3.5 h-3.5 text-primary/70" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Señal GSM</span>
        </div>
        <div className="text-[11px] font-bold text-right text-foreground">
            {vehicle.senal_gsm}
        </div>
      </div>

      <VehicleRouteMatch vehicle={vehicle} compact />

      <div className="pt-2 border-t border-border/30 flex items-center justify-between text-[9px] text-muted-foreground/80">
        <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{format(fromUnixTime(vehicle.fecha), 'HH:mm:ss')}</span>
        </div>
        <span className="font-mono text-[8px] opacity-60 uppercase">Unit: {vehicle.id_vehiculo}</span>
      </div>
    </div>
  );
}
