import { describe, it, expect } from 'vitest';
import { additionalTotals, eligibleAdditionalLines, type AdditionalLine } from '@/modules/additional-quotations/model';
const line = (patch: Partial<AdditionalLine> = {}): AdditionalLine => ({ id:'new-work',name:'Pintura',section_id:'kitchen',quantity:1,unit:'serv',unit_price:20000,contractor_unit_price:12000,payer_role:'owner',payment_nature:'required',is_pending_quote:false,...patch });
describe('independent additional quotation rules',()=>{
 it('keeps 100000 original separate from 20000 additional',()=>{const original=[line({unit_price:100000})];expect(additionalTotals(original,'fixed',0,0).total).toBe(100000);expect(additionalTotals([line()],'fixed',0,0).total).toBe(20000);expect(original[0].unit_price).toBe(100000);});
 it('excludes pending price from sums',()=>{expect(additionalTotals([line({is_pending_quote:true})],'fixed',0,19).total).toBe(0);});
 it('does not treat a quoted zero price as pending',()=>{expect(eligibleAdditionalLines([line({unit_price:0})],[{repair_item_id:'new-work',decision:'accepted',comment:null}],[])).toHaveLength(1);});
 it('excludes pending items from orders even when accepted',()=>{expect(eligibleAdditionalLines([line({is_pending_quote:true})],[{repair_item_id:'new-work',decision:'accepted',comment:null}],[])).toHaveLength(0);});
 it('rejects observed and rejected lines from assignment',()=>{expect(eligibleAdditionalLines([line()],[{repair_item_id:'new-work',decision:'observed',comment:null}],[])).toHaveLength(0);expect(eligibleAdditionalLines([line()],[{repair_item_id:'new-work',decision:'rejected',comment:null}],[])).toHaveLength(0);});
 it('does not assign a line already assigned',()=>{expect(eligibleAdditionalLines([line()],[{repair_item_id:'new-work',decision:'accepted',comment:null}],['new-work'])).toHaveLength(0);});
 it('uses only own decisions across independent additional quotations',()=>{expect(eligibleAdditionalLines([line({id:'other-work'})],[{repair_item_id:'new-work',decision:'accepted',comment:null}],[])).toHaveLength(0);});
 it('calculates own discount, tax and margin',()=>{expect(additionalTotals([line()],'percentage',10,19)).toEqual({owner:20000,tenant:0,subtotal:20000,discount:2000,tax:3420,total:21420,cost:12000,margin:6000});});
});
