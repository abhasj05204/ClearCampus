CREATE TABLE `clearance_records` (
	`revision` integer PRIMARY KEY NOT NULL,
	`snapshot` text NOT NULL,
	`action` text NOT NULL,
	`recorded` text NOT NULL
);
