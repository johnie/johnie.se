CREATE TABLE IF NOT EXISTS `SPOTIFY` (
	`album` text NOT NULL,
	`artist` text NOT NULL,
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`last_played_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`play_count` integer DEFAULT 1 NOT NULL,
	`song_url` text NOT NULL,
	`title` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `SPOTIFY_song_url_unique` ON `SPOTIFY` (`song_url`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `last_played_at_idx` ON `SPOTIFY` (`last_played_at`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `VIEWS` (
	`count` integer DEFAULT 0 NOT NULL,
	`slug` text PRIMARY KEY NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
