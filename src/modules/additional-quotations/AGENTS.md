# Additional quotation architecture
- Chilean additional quotations own their drafts, version snapshots, decisions and work orders in separate tables; never reuse original inspection publication or work-order triggers. Why: original links, reports, state and integration events must remain unchanged.
- Registered and external additional work orders share a scoped module; external execution is recorded by authorized Homie staff without creating provider accounts or catalog entries. Why: outside providers must not gain inspection access.
- Public additional documents are returned only through property/token/version-scoped RPCs with customer-only fields; private evidence stays in a dedicated RLS-protected bucket. Why: costs and contacts must not leak.
