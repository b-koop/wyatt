ALTER TABLE procurement.goods_receipts DROP CONSTRAINT goods_receipts_accepted_quantity_check;

ALTER TABLE procurement.goods_receipts
  ADD COLUMN disputed_quantity bigint NOT NULL DEFAULT 0,
  ADD CONSTRAINT procurement_receipt_quantity_bounds CHECK (
    accepted_quantity >= 0 AND disputed_quantity >= 0
    AND accepted_quantity::numeric + disputed_quantity BETWEEN 1 AND 9007199254740991
  );
