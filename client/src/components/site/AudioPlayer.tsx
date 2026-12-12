import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** 作品配樂：一個按鈕、一條細進度線，不做成播放器面板。 */
export function AudioPlayer({ url, title }: { url?: string | null; title?: string | null }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setFailed(false);
  }, [url]);

  if (!url) return null;

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => setFailed(true));
    } else {
      el.pause();
    }
  };

  return (
    <div className="border border-hairline bg-card/70 px-5 py-4">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "暫停配樂" : "播放配樂"}
          className="flex h-10 w-10 shrink-0 items-center justify-center border border-ochre/50 text-ochre transition-colors hover:bg-ochre hover:text-primary-foreground"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">作品配樂</p>
          <p className="mt-1 truncate font-serif text-sm text-ink">{title || "未命名曲目"}</p>
          <div className="mt-2 h-px w-full bg-hairline">
            <div className="h-px bg-ochre transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
      {failed && (
        <p className="mt-3 text-xs text-destructive">這段配樂目前無法播放，可能是網址失效。</p>
      )}
      <audio
        ref={ref}
        src={url}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onError={() => setFailed(true)}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration)) {
            setProgress(Math.min(100, (el.currentTime / el.duration) * 100));
          }
        }}
      />
    </div>
  );
}
