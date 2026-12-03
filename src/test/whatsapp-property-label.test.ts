import { describe, expect, it } from 'vitest';
import { whatsappPropertyLabel } from '@/lib/whatsapp-property-label';

describe('WhatsApp property label', () => {
  it('uses the address instead of the name that includes the investor', () => {
    expect(whatsappPropertyLabel({ address: 'Carlos Pezoa Véliz, 0143, D 909, Estación Central, Santiago', property_name: 'Carlos Pezoa Véliz 0143 D 909 , Santiago - Manuel Fuenzalida Quevedo' }))
      .toBe('Carlos Pezoa Véliz, 0143, D 909, Estación Central, Santiago');
  });
  it('drops the investor from the name when there is no address', () => {
    expect(whatsappPropertyLabel({ address: null, property_name: 'Pasaje Cirilo 1978 , Santiago - Milam Eugenia Castillo' })).toBe('Pasaje Cirilo 1978 , Santiago');
  });
});
