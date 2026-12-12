ALTER TABLE "artworks" ADD COLUMN "stock_quantity" integer;--> statement-breakpoint
-- 範例木雕給一個現貨數量，示範量產品的顯示方式
UPDATE "artworks" SET "stock_quantity" = 24 WHERE "category" = 'woodcarving' AND "is_sample" = true;
