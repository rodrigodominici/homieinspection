# hubspot-checkout-date-sync

- CL check-out FTR cleared in HubSpot (`clear_date`): resolve by lease-contract reference, never property alone; DB functions `ftr_archive_checkout`/`ftr_restore_checkout` archive not-started ones, flag the rest, and only reactivate `archived_source = hubspot_ftr_cleared`; `archived` rows are admin-only (restrictive RLS) and status-locked by trigger. Why: a withdrawn tenant must not leave a live visit, nor touch another contract's check-out.
