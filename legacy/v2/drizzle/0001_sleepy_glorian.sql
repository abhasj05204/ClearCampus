CREATE TABLE `answers` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`student` text NOT NULL,
	`file` text NOT NULL,
	`note` text NOT NULL,
	`status` text NOT NULL,
	`stamp` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `answers_work_student_unique` ON `answers` (`work`,`student`);--> statement-breakpoint
CREATE TABLE `attendance` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`student` text NOT NULL,
	`month` text NOT NULL,
	`attended` integer NOT NULL,
	`total` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_subject_student_month_unique` ON `attendance` (`subject`,`student`,`month`);--> statement-breakpoint
CREATE TABLE `classes` (
	`id` text PRIMARY KEY NOT NULL,
	`college` text NOT NULL,
	`department` text NOT NULL,
	`program` text NOT NULL,
	`course` text NOT NULL,
	`cycle` text NOT NULL,
	`term` text NOT NULL,
	`section` text NOT NULL,
	`session` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`closed` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `classes_college_department_program_course_cycle_term_section_session_unique` ON `classes` (`college`,`department`,`program`,`course`,`cycle`,`term`,`section`,`session`);--> statement-breakpoint
CREATE TABLE `colleges` (
	`id` text PRIMARY KEY NOT NULL,
	`groupName` text NOT NULL,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`active` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `colleges_groupName_name_unique` ON `colleges` (`groupName`,`name`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` integer PRIMARY KEY NOT NULL,
	`college` text NOT NULL,
	`room` text NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`details` text NOT NULL,
	`stamp` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `forms` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`student` text NOT NULL,
	`approver` text NOT NULL,
	`stamp` text NOT NULL,
	`forwarded` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `forms_room_student_unique` ON `forms` (`room`,`student`);--> statement-breakpoint
CREATE TABLE `owner` (
	`uid` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`college` text NOT NULL,
	`uid` text NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`role` text NOT NULL,
	`active` integer NOT NULL,
	`permissions` text NOT NULL,
	`phone` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `people_college_code_unique` ON `people` (`college`,`code`);--> statement-breakpoint
CREATE TABLE `roster` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`person` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `roster_room_person_unique` ON `roster` (`room`,`person`);--> statement-breakpoint
CREATE TABLE `signoffs` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`student` text NOT NULL,
	`teacher` text NOT NULL,
	`stamp` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `signoffs_subject_student_unique` ON `signoffs` (`subject`,`student`);--> statement-breakpoint
CREATE TABLE `staff` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`person` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `staff_subject_person_unique` ON `staff` (`subject`,`person`);--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subjects_room_name_unique` ON `subjects` (`room`,`name`);--> statement-breakpoint
CREATE TABLE `work` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`deadline` text NOT NULL,
	`file` text NOT NULL,
	`kind` text NOT NULL
);
