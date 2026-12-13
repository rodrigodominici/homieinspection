import { describe, expect, it } from 'vitest';

// Run against explicitly supplied QA records, never an arbitrary live order.
const url = process.env.SUPABASE_URL;
const token = process.env.TEST_CONTRACTOR_ACCESS_TOKEN;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const inspectionId = process.env.TEST_INSPECTION_ID;
const repairId = process.env.TEST_REPAIR_ID;
const sectionId = process.env.TEST_SECTION_ID;
const itemId = process.env.TEST_WORK_ITEM_ID;
const otherInspectionId = process.env.TEST_OTHER_INSPECTION_ID;
const configured = !!(url && token && key && inspectionId && repairId && sectionId && itemId && otherInspectionId);

async function request(path: string, body?: object) {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key ?? '', Authorization: `Bearer ${token ?? ''}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  expect(response.status).toBe(200);
  return response.json();
}

describe.skipIf(!configured)('Assigned contractor work evidence', () => {
  it('reads the repair needed to upload before/after photos', async () => {
    const rows = await request(`inspection_repair_items?id=eq.${repairId}&select=id,inspection_section_id`);
    expect(rows).toEqual([{ id: repairId, inspection_section_id: sectionId }]);
  });
  it('reads the assigned repair section', async () => {
    const rows = await request(`inspection_sections?id=eq.${sectionId}&select=id`);
    expect(rows).toEqual([{ id: sectionId }]);
  });
  it('reads back the uploaded after photograph', async () => {
    const rows = await request(`inspection_photos?work_order_item_id=eq.${itemId}&photo_stage=eq.after&select=work_order_item_id,photo_stage`);
    expect(rows).toEqual([{ work_order_item_id: itemId, photo_stage: 'after' }]);
  });
  it('keeps personal inspection rows inaccessible', async () => {
    expect(await request(`inspections?id=eq.${inspectionId}&select=id`)).toEqual([]);
  });
  it('authorizes only the assigned inspection through the evidence helper', async () => {
    expect(await request('rpc/contractor_can_read_work_evidence', { p_inspection_id: inspectionId })).toBe(true);
    expect(await request('rpc/contractor_can_read_work_evidence', { p_inspection_id: otherInspectionId })).toBe(false);
  });
  it('does not reveal another company’s repair items', async () => {
    expect(await request(`inspection_repair_items?inspection_id=eq.${otherInspectionId}&select=id`)).toEqual([]);
  });
  it('reads non-personal findings without exposing contact answers', async () => {
    const rows = await request(`inspection_field_values?inspection_id=eq.${inspectionId}&select=field_label,value_text&order=sort_order`);
    expect(rows).toEqual([{ field_label: 'Estado del piso', value_text: 'Reparar' }]);
  });
});