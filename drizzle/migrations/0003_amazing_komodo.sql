CREATE TABLE "buyers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"contact_person" text,
	"buyer_type" text DEFAULT 'other' NOT NULL,
	"interested_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'prospect' NOT NULL,
	"email" text,
	"phone" text,
	"region" text,
	"source" text,
	"budget_note" text,
	"notes" text,
	"next_follow_up" text,
	"source_inquiry_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "buyers" ADD CONSTRAINT "buyers_source_inquiry_id_inquiries_id_fk" FOREIGN KEY ("source_inquiry_id") REFERENCES "public"."inquiries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "buyers_status_idx" ON "buyers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "buyers_type_idx" ON "buyers" USING btree ("buyer_type");