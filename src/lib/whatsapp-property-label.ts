// Tenant-facing WhatsApp text must never include the owner/investor name that HubSpot appends to property_name.
export function whatsappPropertyLabel(p: { address?: string | null; property_name?: string | null }): string {
  const address = p.address?.trim();
  if (address) return address;
  const name = p.property_name?.trim() ?? '';
  const idx = name.lastIndexOf(' - ');
  return (idx > 0 ? name.slice(0, idx) : name).trim();
}
