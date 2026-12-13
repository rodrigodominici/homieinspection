import { describe, expect, it } from 'vitest';
import { itemNeedsWarrantyPhotos } from '@/modules/work-orders/api/work-orders.service';
import type { InspectionPhoto, WorkOrderFinalCheck } from '@/lib/types';

function makePhoto(stage: InspectionPhoto['photo_stage'], createdAt: string): InspectionPhoto {
  return {
    id: crypto.randomUUID(),
    inspection_id: 'insp-1',
    inspection_section_id: 'sec-1',
    field_key: null,
    group_key: 'photo',
    storage_bucket: 'inspection-photos',
    storage_path: `inspections/insp-1/obra-${stage}/p.jpg`,
    public_url: null,
    caption: null,
    sort_order: 0,
    uploaded_by: null,
    created_at: createdAt,
    work_order_item_id: 'item-1',
    photo_stage: stage,
  };
}

function makeCheck(result: 'complies' | 'not_complies', createdAt: string): WorkOrderFinalCheck {
  return {
    id: crypto.randomUUID(),
    work_order_id: 'wo-1',
    work_order_item_id: 'item-1',
    result,
    comment: result === 'not_complies' ? 'Pintura con manchas' : null,
    photo_path: null,
    created_at: createdAt,
  };
}

describe('Warranty photo requirement on non-compliant items', () => {
  it('does not require warranty photos when there is no final check or item complies', () => {
    expect(itemNeedsWarrantyPhotos({ latest_final_check: null, photos: [] })).toBe(false);
    expect(itemNeedsWarrantyPhotos({
      latest_final_check: makeCheck('complies', '2026-12-13T10:00:00Z'),
      photos: [],
    })).toBe(false);
  });

  it('requires a warranty photo when latest check is not_complies even if after photos exist', () => {
    expect(itemNeedsWarrantyPhotos({
      latest_final_check: makeCheck('not_complies', '2026-12-13T10:00:00Z'),
      photos: [makePhoto('after', '2026-12-13T09:00:00Z')],
    })).toBe(true);
  });

  it('requires a new warranty photo when an older warranty photo predates the latest not_complies check', () => {
    expect(itemNeedsWarrantyPhotos({
      latest_final_check: makeCheck('not_complies', '2026-12-13T12:00:00Z'),
      photos: [makePhoto('warranty', '2026-12-13T11:00:00Z')],
    })).toBe(true);
  });

  it('is satisfied once a warranty photo is uploaded after the not_complies check', () => {
    expect(itemNeedsWarrantyPhotos({
      latest_final_check: makeCheck('not_complies', '2026-12-13T12:00:00Z'),
      photos: [
        makePhoto('after', '2026-12-13T09:00:00Z'),
        makePhoto('warranty', '2026-12-13T12:05:00Z'),
      ],
    })).toBe(false);
  });
});