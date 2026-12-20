import { MusicNoteIcon } from "@phosphor-icons/react/dist/ssr";

import type { SongData } from "@/lib/spotify-types";

export const Spotify = ({ song }: { song: SongData | null }) => {
  if (!song) {
    return null;
  }

  return (
    <a
      className="group text-muted-foreground hover:text-heading flex items-center gap-2 text-sm transition-colors"
      href={song.songUrl}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MusicNoteIcon
        className={song.isPlaying ? "text-spotify" : "text-muted-foreground"}
        size={16}
      />
      <div className="flex min-w-0 items-center gap-1">
        <span className="text-body group-hover:text-strong truncate font-medium">
          {song.title}
        </span>
        <span className="text-muted-foreground shrink-0">by</span>
        <span className="text-muted-foreground group-hover:text-heading truncate">
          {song.artist}
        </span>
      </div>
    </a>
  );
};
