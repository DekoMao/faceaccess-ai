ALTER TABLE `app_users` ADD `consent_revoked_at` timestamp;--> statement-breakpoint
ALTER TABLE `app_users` ADD `consent_revoked_reason` varchar(255);--> statement-breakpoint
ALTER TABLE `app_users` ADD `data_retention_until` timestamp;--> statement-breakpoint
ALTER TABLE `app_users` ADD `legal_basis` varchar(100) DEFAULT 'consentimento';--> statement-breakpoint
ALTER TABLE `app_users` ADD `registered_from_ip` varchar(45);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `ip_address` varchar(45);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `user_agent` varchar(500);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `severity` enum('info','warning','critical') DEFAULT 'info' NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `integrity_hash` varchar(64);