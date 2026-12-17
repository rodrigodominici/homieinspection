import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { isReceiverRole } from '@/lib/receiver-roles';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InspectionStatusBadge } from '@/components/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import AdminLayout from '@/components/AdminLayout';
import { getEffectiveSnapshot } from '@/lib/inspection-utils';
import { INSPECTION_LIST_COLUMNS, PROFILE_LIST_COLUMNS } from '@/lib/inspection-columns';
import { measureOperation } from '@/lib/monitoring';
import { useMarket } from '@/contexts/MarketContext';
import {
  getContractDateMicroLabel,
  getContractDateShortLabel,
  getInspectionTypeLabel,
  normalizeInspectionType,
} from '@/lib/inspection-type-labels';
import {
  isTerminalScheduleStatus,
  getTypeVisualTokens,
  formatScheduleDate,
  getProximityBucket,
  PROXIMITY_LABELS,
  type ScheduleTypeFilter,
  type ProximityBucket,
} from '@/lib/schedule-helpers';
import type { Inspection, Profile } from '@/lib/types';
import { ChevronLeft, ChevronRight, MapPin, User, CalendarClock, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScheduledInspection extends Inspection {
  scheduleDatetime: Date | null;
  contractEndDate: Date | null;
  inspectorName: string | null;
}

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8);

function getMonday(d: Date): Date {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

const DAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

type ScheduleFilter = 'all' | 'programmed' | 'to_coordinate';

export default function AdminSchedule() {
  const [inspections, setInspections] = useState<ScheduledInspection[]>([]);
  const { matchesMarket } = useMarket();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [filterInspector, setFilterInspector] = useState('all');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('all');
  const [typeFilter, setTypeFilter] = useState<ScheduleTypeFilter>('all');

  useEffect(() => {
    const fetch = async () => {
      const [inspRes, profilesRes] = await measureOperation('admin_schedule_load', () =>
        Promise.all([
          supabase
            .from('inspections')
            .select(`${INSPECTION_LIST_COLUMNS}, inspector:profiles!inspections_inspector_id_fkey(full_name)`)
            .neq('status', 'archived')
            .order('updated_at', { ascending: false }),
          supabase.from('profiles').select(PROFILE_LIST_COLUMNS).eq('is_active', true).order('full_name'),
        ]),
      );


      const items = ((inspRes.data ?? []) as unknown as (Inspection & { inspector: { full_name: string } | null })[]).map((insp) => {
        const snapshot = getEffectiveSnapshot(insp);
        const fecha = snapshot?.fecha_recoleccion_llaves as string | undefined;
        const hora = snapshot?.hora_recoleccion_llaves as string | undefined;
        let scheduleDatetime: Date | null = null;
        if (fecha) {
          scheduleDatetime = new Date(`${fecha}T${hora || '00:00'}`);
          if (isNaN(scheduleDatetime.getTime())) scheduleDatetime = null;
        }
        let contractEndDate: Date | null = null;
        const contractEnd = snapshot?.fecha_de_termino_real_de_contrato as string | undefined;
        if (contractEnd) {
          contractEndDate = new Date(`${contractEnd}T00:00:00`);
          if (isNaN(contractEndDate.getTime())) contractEndDate = null;
        }
        return { ...insp, scheduleDatetime, contractEndDate, inspectorName: insp.inspector?.full_name ?? null };
      });

      setInspections(items);
      setProfiles((profilesRes.data ?? []) as unknown as Profile[]);
      setLoading(false);
    };
    fetch();
  }, []);

  const inspectorsList = profiles.filter(p => isReceiverRole(p.role));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date().toDateString();

  // A) Excluir estados terminales del calendario operativo.
  const scopedInspections = inspections.filter(i => matchesMarket(i.market));
  const operational = scopedInspections.filter(i => !isTerminalScheduleStatus(i.status));
  const terminalCount = scopedInspections.length - operational.length;

  const filtered = operational.filter(i => {
    if (filterInspector !== 'all' && i.inspector_id !== filterInspector) return false;
    if (typeFilter !== 'all') {
      if (normalizeInspectionType(i.inspection_type) !== typeFilter) return false;
    }
    return true;
  });

  // Categorize
  const programmed = filtered.filter(i => i.scheduleDatetime);
  const toCoordinate = filtered.filter(i => !i.scheduleDatetime && i.contractEndDate);
  const unscheduled = filtered.filter(i => !i.scheduleDatetime && !i.contractEndDate);

  // Grid for programmed items
  const grid = useMemo(() => {
    const map: Map<string, ScheduledInspection[]> = new Map();
    if (scheduleFilter === 'to_coordinate') return map;
    for (const insp of programmed) {
      const dt = insp.scheduleDatetime!;
      const dayKey = dt.toDateString();
      const hour = dt.getHours();
      const key = `${dayKey}-${hour}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(insp);
    }
    return map;
  }, [programmed, scheduleFilter]);

  // Coordination items per day (day-header banner)
  const coordinationByDay = useMemo(() => {
    const map: Map<string, ScheduledInspection[]> = new Map();
    if (scheduleFilter === 'programmed') return map;
    for (const insp of toCoordinate) {
      const dayKey = insp.contractEndDate!.toDateString();
      if (!map.has(dayKey)) map.set(dayKey, []);
      map.get(dayKey)!.push(insp);
    }
    return map;
  }, [toCoordinate, scheduleFilter]);

  const hasCoordinationRow = weekDays.some(d => (coordinationByDay.get(d.toDateString()) ?? []).length > 0);

  // Bottom sections: items not visible in current week, agrupados por proximidad.
  const weekDayStrings = new Set(weekDays.map(d => d.toDateString()));
  const toCoordinateBottomRaw = toCoordinate
    .filter(i => !weekDayStrings.has(i.contractEndDate!.toDateString()))
    .sort((a, b) => (a.contractEndDate!.getTime()) - (b.contractEndDate!.getTime()));

  const toCoordinateGroups = useMemo(() => {
    const groups: Record<ProximityBucket, ScheduledInspection[]> = {
      overdue: [], this_week: [], upcoming: [],
    };
    for (const insp of toCoordinateBottomRaw) {
      const bucket = getProximityBucket(insp.contractEndDate!, weekStart);
      groups[bucket].push(insp);
    }
    return groups;
  }, [toCoordinateBottomRaw, weekStart]);

  return (
    <AdminLayout>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-h2">Calendario de Inspecciones</h1>
          <div className="flex items-center gap-3">
            <Select value={filterInspector} onValueChange={setFilterInspector}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filtrar inspector" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los inspectores</SelectItem>
                {inspectorsList.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Filter pills: estado + tipo */}
        <div className="flex items-center gap-2 flex-wrap">
          {([
            { value: 'all' as const, label: 'Todas' },
            { value: 'programmed' as const, label: 'Coordinadas' },
            { value: 'to_coordinate' as const, label: 'Por coordinar' },
          ]).map(pill => (
            <Button
              key={pill.value}
              variant={scheduleFilter === pill.value ? 'default' : 'outline'}
              size="sm"
              className="rounded-full h-8 px-4 text-xs"
              onClick={() => setScheduleFilter(pill.value)}
            >
              {pill.label}
            </Button>
          ))}
          <span className="text-muted-foreground/40 mx-1">|</span>
          {([
            { value: 'all' as const, label: 'Todos los tipos' },
            { value: 'check_out' as const, label: 'Check-out' },
            { value: 'captacion' as const, label: 'Captación' },
            { value: 'check_in' as const, label: 'Check-in' },
          ]).map(pill => (
            <Button
              key={pill.value}
              variant={typeFilter === pill.value ? 'default' : 'outline'}
              size="sm"
              className="rounded-full h-8 px-4 text-xs"
              onClick={() => setTypeFilter(pill.value)}
            >
              {pill.label}
            </Button>
          ))}
          {terminalCount > 0 && (
            <span className="ml-auto text-tiny text-muted-foreground">
              {terminalCount} fuera de agenda (publicadas/aprobadas)
            </span>
          )}
        </div>

        {/* Week navigation */}
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(getMonday(new Date()))}>
            Hoy
          </Button>
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            {weekStart.toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })} — {addDays(weekStart, 6).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>

        {loading ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : (
          <>
            {/* Week grid */}
            <div className="border rounded-xl overflow-auto">
              <div className="grid grid-cols-[60px_repeat(7,1fr)] min-w-[900px]">
                {/* Header row */}
                <div className="border-b border-r bg-muted/30 p-2" />
                {weekDays.map((day, i) => (
                  <div
                    key={i}
                    className={cn(
                      "border-b border-r p-2 text-center",
                      day.toDateString() === today && "bg-primary/5"
                    )}
                  >
                    <p className="text-tiny font-medium text-muted-foreground">{DAY_LABELS[i]}</p>
                    <p className={cn(
                      "text-sm font-semibold",
                      day.toDateString() === today && "text-primary"
                    )}>{day.getDate()}</p>
                  </div>
                ))}

                {/* Coordination banner row */}
                {hasCoordinationRow && (
                  <>
                    <div className="border-b border-r bg-amber-50/50 p-1 text-tiny text-amber-700 text-right pr-2 flex items-start justify-end pt-1 font-medium">
                      Coord.
                    </div>
                    {weekDays.map((day, dayIdx) => {
                      const items = coordinationByDay.get(day.toDateString()) ?? [];
                      return (
                        <div
                          key={`coord-${dayIdx}`}
                          className={cn(
                            "border-b border-r p-0.5 min-h-[40px] bg-amber-50/30",
                            day.toDateString() === today && "bg-amber-50/50"
                          )}
                        >
                          {items.map(insp => {
                            const tokens = getTypeVisualTokens(insp.inspection_type);
                            return (
                              <a
                                key={insp.id}
                                href={`/admin/inspections/${insp.id}`}
                                className={tokens.bannerItemClass}
                                title={`${insp.property_name ?? insp.property_id} — Por coordinar (${getInspectionTypeLabel(insp.inspection_type)})`}
                              >
                                <span className="font-semibold">Por coordinar · {getInspectionTypeLabel(insp.inspection_type)}</span>
                                <span className="block truncate font-medium">{insp.property_name ?? insp.property_id}</span>
                                <span className={tokens.bannerSubtextClass}>
                                  {getContractDateMicroLabel(insp.inspection_type)}: {formatScheduleDate(insp.contractEndDate!, insp.inspection_type, { day: 'numeric', month: 'short' })}
                                </span>
                                {insp.inspectorName && <span className={tokens.bannerInspectorClass}>{insp.inspectorName}</span>}
                              </a>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* Hour rows — only show if not filtering to_coordinate only */}
                {scheduleFilter !== 'to_coordinate' && HOURS.map((hour) => (
                  <div key={`row-${hour}`} className="contents">
                    <div className="border-b border-r p-1 text-tiny text-muted-foreground text-right pr-2 h-16 flex items-start justify-end pt-1">
                      {hour}:00
                    </div>
                    {weekDays.map((day, dayIdx) => {
                      const key = `${day.toDateString()}-${hour}`;
                      const items = grid.get(key) ?? [];
                      return (
                        <div
                          key={`${hour}-${dayIdx}`}
                          className={cn(
                            "border-b border-r h-16 p-0.5 overflow-hidden",
                            day.toDateString() === today && "bg-primary/[0.02]"
                          )}
                        >
                          {items.map((insp) => (
                            <a
                              key={insp.id}
                              href={`/admin/inspections/${insp.id}`}
                              className="block rounded-md bg-primary/10 text-primary px-1.5 py-0.5 text-[10px] leading-tight truncate hover:bg-primary/20 transition-colors mb-0.5"
                              title={`${insp.property_name ?? insp.property_id} — ${insp.inspectorName ?? 'Sin inspector'}`}
                            >
                              <span className="font-medium">{insp.property_name ?? insp.property_id}</span>
                              {insp.inspectorName && <span className="block text-muted-foreground truncate">{insp.inspectorName}</span>}
                            </a>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Por coordinar bottom — agrupado por proximidad */}
            {scheduleFilter !== 'programmed' && toCoordinateBottomRaw.length > 0 && (
              <section className="space-y-5">
                {(['overdue', 'this_week', 'upcoming'] as const).map(bucket => {
                  const items = toCoordinateGroups[bucket];
                  if (items.length === 0) return null;
                  return (
                    <div key={bucket}>
                      <h2 className="text-caption font-medium text-muted-foreground uppercase tracking-wider mb-3">
                        Por coordinar · {PROXIMITY_LABELS[bucket]} ({items.length})
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {items.map((insp) => {
                          const tokens = getTypeVisualTokens(insp.inspection_type);
                          return (
                            <a key={insp.id} href={`/admin/inspections/${insp.id}`}>
                              <Card className={tokens.cardRingClass}>
                                <CardContent className="py-3">
                                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                    <span className={tokens.chipClass}>Por coordinar</span>
                                    <span className={tokens.chipClass}>{getInspectionTypeLabel(insp.inspection_type)}</span>
                                  </div>
                                  <p className="font-medium text-sm truncate">{insp.property_name ?? insp.property_id}</p>
                                  <div className="flex items-center gap-1 text-tiny text-muted-foreground mt-1">
                                    <MapPin className="h-3 w-3" /> <span className="truncate">{insp.address ?? 'Sin dirección'}</span>
                                  </div>
                                  <div className={tokens.dateLineClass}>
                                    <FileText className="h-3 w-3" />
                                    <span>{getContractDateShortLabel(insp.inspection_type)}: {formatScheduleDate(insp.contractEndDate!, insp.inspection_type)}</span>
                                  </div>
                                  {insp.inspectorName && (
                                    <span className="text-tiny text-muted-foreground flex items-center gap-1 mt-1">
                                      <User className="h-3 w-3" /> {insp.inspectorName}
                                    </span>
                                  )}
                                </CardContent>
                              </Card>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Sin programar */}
            {scheduleFilter !== 'programmed' && unscheduled.length > 0 && (
              <section>
                <h2 className="text-caption font-medium text-muted-foreground uppercase tracking-wider mb-3">
                  Sin programar ({unscheduled.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {unscheduled.map((insp) => (
                    <a key={insp.id} href={`/admin/inspections/${insp.id}`}>
                      <Card className="border-0 ring-1 ring-border shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="py-3">
                          <p className="font-medium text-sm truncate">{insp.property_name ?? insp.property_id}</p>
                          <div className="flex items-center gap-1 text-tiny text-muted-foreground mt-1">
                            <MapPin className="h-3 w-3" /> <span className="truncate">{insp.address ?? 'Sin dirección'}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <InspectionStatusBadge status={insp.status} />
                            {insp.inspectorName && (
                              <span className="text-tiny text-muted-foreground flex items-center gap-1">
                                <User className="h-3 w-3" /> {insp.inspectorName}
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
