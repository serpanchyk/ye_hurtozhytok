CREATE TABLE `outages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`start_min` integer NOT NULL,
	`end_min` integer NOT NULL,
	`warned_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outages_slot_idx` ON `outages` (`date`,`start_min`,`end_min`);--> statement-breakpoint
ALTER TABLE `residents` ADD `power_alerts` integer DEFAULT true NOT NULL;