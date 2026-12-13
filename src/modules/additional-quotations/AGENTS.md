# Additional quotation architecture
- Chilean additional quotations own their drafts, version snapshots, decisions and work orders in separate tables; never reuse original inspection publication or work-order triggers. Why: original links, reports, state and integration events must remain unchanged.
- Registered and external additional work orders share a scoped module; external execution is recorded by authorized Homie staff without creating provider accounts or catalog entries. Why: outside providers must not gain inspection access.
- Public additional documents are returned only through property/token/version-scoped RPCs with customer-only fields; private evidence stays in a dedicated RLS-protected bucket. Why: costs and contacts must not leak.
- Revised pricing lives in staff-only additional_work_effective_snapshots, never in contractor-readable order rows. Why: contractor access to its order must not reveal customer pricing or other providers' costs.
- External-provider assignment overrides the quotation default contractor explicitly. Why: a registered default must not prevent choosing an external provider for an additional order.
