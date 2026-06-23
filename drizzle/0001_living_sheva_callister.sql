CREATE TABLE `access_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`app_user_id` int,
	`device_id` int,
	`decision` enum('autorizado','negado','erro') NOT NULL,
	`distance` float,
	`threshold` float,
	`reason` text,
	`captured_image_key` varchar(500),
	`captured_image_url` text,
	`is_online` boolean NOT NULL DEFAULT true,
	`occurred_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `access_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `app_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(150) NOT NULL,
	`email` varchar(150),
	`employee_code` varchar(50),
	`department` varchar(100),
	`job_role` varchar(50),
	`access_role` enum('Admin','Operador','Auditor') NOT NULL DEFAULT 'Operador',
	`status` enum('ativo','inativo') NOT NULL DEFAULT 'ativo',
	`consent_accepted` boolean NOT NULL DEFAULT false,
	`consent_accepted_at` timestamp,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`performed_by_user_id` int,
	`performed_by_name` varchar(150),
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(50),
	`entity_id` int,
	`details` text,
	`occurred_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `devices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`code` varchar(50) NOT NULL,
	`location` varchar(150),
	`device_type` enum('camera','catraca','leitor','outro') NOT NULL DEFAULT 'camera',
	`status` enum('online','offline','manutencao') NOT NULL DEFAULT 'offline',
	`last_sync_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `devices_id` PRIMARY KEY(`id`),
	CONSTRAINT `devices_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `face_embeddings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`face_id` int NOT NULL,
	`app_user_id` int NOT NULL,
	`model_name` varchar(100) NOT NULL DEFAULT 'Facenet',
	`embedding_json` text NOT NULL,
	`embedding_dimension` int NOT NULL DEFAULT 128,
	`status` enum('ativo','inativo') NOT NULL DEFAULT 'ativo',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `face_embeddings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `faces` (
	`id` int AUTO_INCREMENT NOT NULL,
	`app_user_id` int NOT NULL,
	`image_key` varchar(500) NOT NULL,
	`image_url` text NOT NULL,
	`status` enum('ativo','inativo') NOT NULL DEFAULT 'ativo',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `faces_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `permissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`app_user_id` int NOT NULL,
	`device_id` int NOT NULL,
	`valid_from` timestamp,
	`valid_until` timestamp,
	`allowed_days` varchar(20) DEFAULT '1,2,3,4,5',
	`time_window_start` varchar(5) DEFAULT '00:00',
	`time_window_end` varchar(5) DEFAULT '23:59',
	`status` enum('ativo','inativo') NOT NULL DEFAULT 'ativo',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `permissions_id` PRIMARY KEY(`id`)
);
