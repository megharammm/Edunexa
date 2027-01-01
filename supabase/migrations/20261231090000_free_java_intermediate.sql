-- Owner approved free pricing for all nine courses. Only this draft was nonzero.
-- Idempotent: skips the free price, other prices and approved or published courses.
-- Rollback before approval: restore 499 on this draft only, subject to owner approval.
update public.courses set price_inr=0 where slug='java-programming-intermediate' and price_inr=499 and not price_approved and not is_published returning slug,price_inr,price_approved,is_published;
-- Verify: select slug,price_inr from public.courses where price_inr<>0;
