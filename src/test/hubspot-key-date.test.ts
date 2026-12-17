import { describe, expect, it } from 'vitest';
import { resolveHubSpotProperty } from '../../supabase/functions/hubspot-update-inspection/property-map';

describe('HubSpot key collection date destination', () => {
  it('uses the verified Chilean deal field for captaciones', () => {
    expect(resolveHubSpotProperty('key_collection_date', 'captacion', 'CL')).toBe('fecha_recoleccion_llaves');
  });
  it('keeps Mexican captaciones on the technical visit field', () => {
    expect(resolveHubSpotProperty('key_collection_date', 'captacion', 'MX')).toBe('fecha_de_visita_tecnica');
  });
  it('sends the Mexican captacion submission date to the form reception field', () => {
    expect(resolveHubSpotProperty('checkout_received', 'captacion', 'MX')).toBeNull();
  });
  it('keeps Chilean check-outs on the lease contract field', () => {
    expect(resolveHubSpotProperty('key_collection_date', 'check_out', 'CL')).toBe('fecha_de_recoleccion_de_llaves');
  });
  it('sends Mexican check-out coordination to Fecha de Devolución de Llaves', () => {
    expect(resolveHubSpotProperty('key_collection_date', 'check_out', 'MX')).toBe('fecha_de_devolucion_de_llaves');
  });
  it('sends the Mexican check-out received date to the deal field', () => {
    expect(resolveHubSpotProperty('checkout_received', 'check_out', 'MX')).toBe('fecha_de_recepcion_del_checkout');
  });
});
import { resolveAssigneeProperties } from '../../supabase/functions/hubspot-update-inspection/property-map';
describe('assignees to HubSpot', () => {
  it('Chile check-out sends receptor and ejecutivo_de_operaciones', () => {
    expect(resolveAssigneeProperties('check_out', 'CL', { receptor: '1', executive: '2' }))
      .toEqual({ receptor: '1', ejecutivo_de_operaciones: '2' });
  });
  it('Chile captación uses deal owner fields; Mexico sends nothing', () => {
    expect(resolveAssigneeProperties('captacion', 'CL', { receptor: '1', executive: '2' })).toEqual({ receptor_operaciones: '1', ejecutivo_de_operacion: '2' });
    expect(resolveAssigneeProperties('check_out', 'MX', { receptor: '1', executive: '2' })).toEqual({});
  });
});

describe('final inspector HubSpot field', () => {
  it('Chile check-out sends to Inspector - Trabajos finales', () => {
    expect(resolveHubSpotProperty('final_inspector', 'check_out', 'CL')).toBe('inspector_operaciones_trabajos_finales_cl');
  });
  it('other markets/types send nothing', () => {
    expect(resolveHubSpotProperty('final_inspector', 'check_out', 'MX')).toBeNull();
    expect(resolveHubSpotProperty('final_inspector', 'captacion', 'CL')).toBeNull();
  });
});

describe('captación received date', () => {
  it('Chile captación sends to fecha_de_recepcion_del_checkout_cl on the deal', () => {
    expect(resolveHubSpotProperty('checkout_received', 'captacion', 'CL')).toBe('fecha_de_recepcion_del_checkout_cl');
  });
  it('Chile check-out keeps the lease-contract field', () => {
    expect(resolveHubSpotProperty('checkout_received', 'check_out', 'CL')).toBe('fecha_de_recepcion_del_checkout');
  });
});

import { supportsAssigneesAction } from '../../supabase/functions/hubspot-update-inspection/property-map';
describe('assignment notice to HubSpot', () => {
  it('travels on its own only for Chilean captaciones, with no dated field', () => {
    expect(supportsAssigneesAction('captacion', 'CL')).toBe(true);
    expect(resolveHubSpotProperty('assignees', 'captacion', 'CL')).toBeNull();
    expect(resolveAssigneeProperties('captacion', 'CL', { receptor: '1', executive: '2' }))
      .toEqual({ receptor_operaciones: '1', ejecutivo_de_operacion: '2' });
  });
  it('is not sent for check-outs or Mexico', () => {
    expect(supportsAssigneesAction('check_out', 'CL')).toBe(false);
    expect(supportsAssigneesAction('captacion', 'MX')).toBe(false);
  });
});
