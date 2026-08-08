import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { scheduleState, scheduleLabel, type Schedule } from '@/lib/schedule';
import { CalendarClock } from 'lucide-react';

interface ScheduleFieldsProps {
  idPrefix: string;
  startValue: string;
  endValue: string;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
}

/** Deux champs date/heure (début et fin) pour programmer une diffusion. */
export function ScheduleFields({ idPrefix, startValue, endValue, onStartChange, onEndChange }: ScheduleFieldsProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <CalendarClock className="w-4 h-4 text-primary" />
        <Label className="text-sm">Programmation (optionnel)</Label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-start`} className="text-xs text-muted-foreground">Début</Label>
          <Input
            id={`${idPrefix}-start`}
            type="datetime-local"
            value={startValue}
            onChange={(e) => onStartChange(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-end`} className="text-xs text-muted-foreground">Fin</Label>
          <Input
            id={`${idPrefix}-end`}
            type="datetime-local"
            value={endValue}
            onChange={(e) => onEndChange(e.target.value)}
          />
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Laisser vide pour diffuser sans limite de date.
      </p>
    </div>
  );
}

export function ScheduleBadge({ item }: { item: Schedule }) {
  const state = scheduleState(item);
  const variant = state === 'expired' ? 'destructive' : state === 'scheduled' ? 'secondary' : 'outline';
  return (
    <Badge variant={variant as any} className="text-[10px] gap-1">
      <CalendarClock className="w-3 h-3" />
      {scheduleLabel(item)}
    </Badge>
  );
}
