import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import ContractorLayout from './ContractorLayout';
import ContractorFindingsContent, { withoutContactFields } from './ContractorFindingsContent';
import {
  fetchWorkOrderDetail,
  fetchContractorFindingsReport,
  type FindingsReport,
} from '@/modules/work-orders/api/work-orders.service';

/** Informe de hallazgos en solo lectura, sin precios ni datos de contacto. */
export default function ContractorFindingsReport() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<FindingsReport | null>(null);
  const [propertyName, setPropertyName] = useState<string>('Informe de hallazgos');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    (async () => {
      try {
        const detail = await fetchWorkOrderDetail(id);
        const r = await fetchContractorFindingsReport(id, detail.order.inspection_id);
        if (cancelled) return;
        setReport(withoutContactFields(r));
        setPropertyName(detail.inspection?.address || detail.inspection?.property_id || '');
      } catch {
        if (!cancelled) toast.error('No pudimos abrir el informe');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  return (
    <ContractorLayout
      title="Informe de hallazgos"
      subtitle={propertyName}
      backTo={`/contratista/orden/${id}`}
    >
      {loading ? (
        <>
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </>
      ) : !report ? (
        <Card><CardContent className="p-4 text-sm text-muted-foreground">No hay informe disponible.</CardContent></Card>
      ) : (
        <ContractorFindingsContent report={report} />
      )}
    </ContractorLayout>
  );
}
