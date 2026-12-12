"use client";

import { useEffect, useRef, useState } from "react";


type RequestType = "swing" | "line_dance";
type QueueAnimation = "idle" | "slide-out" | "slide-in";
type PageScale = 0.75 | 0.85 | 1 | 1.1;
type FontSize = 14 | 16 | 18 | 20;
type BoxVisibility = {
  nowPlaying: boolean;
  queue: boolean;
  photo: boolean;
  qr: boolean;
};

type LineDanceInfo = {
  id?: string;
  name: string;
  alsoKnownAs: string | null;
  isOriginalSong: boolean;
  originalSong: {
    trackName: string;
    artistName: string;
  } | null;
};

type PlaybackTrack = {
  spotifyTrackId: string;
  spotifyUri: string;
  trackName: string;
  artistName: string;
  albumName: string | null;
  albumImage: string | null;
  durationMs: number | null;
  explicit: boolean;
  requestType: RequestType;
  requestId: string | null;
  lineDance: LineDanceInfo | null;
};

type PlaybackResponse = {
  isPlaying: boolean;
  nowPlaying: PlaybackTrack | null;
  upcoming: PlaybackTrack[];
  updatedAt: string;
};

function categoryLabel(type: RequestType) {
  return type === "line_dance" ? "Line Dance" : "Swing Song";
}

function AlbumArtwork({
  track,
  className,
}: {
  track: PlaybackTrack;
  className: string;
}) {
  if (track.albumImage) {
    return (
      <img
        src={track.albumImage}
        alt={`${track.trackName} album artwork`}
        className={className}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center bg-[#151515] text-6xl text-white/20`}
    >
      ♪
    </div>
  );
}

function EmptyArtwork({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center bg-[#111111] text-center ${className}`}
    >
      <div>
        <p className="font-heading text-4xl uppercase tracking-[0.08em] text-white/35">
          No Song
        </p>
        <p className="mt-2 text-sm uppercase tracking-[0.22em] text-white/25">
          Waiting for playback
        </p>
      </div>
    </div>
  );
}

function SongTags({ track }: { track: PlaybackTrack }) {
  return (
    <div>
      <p className="font-heading text-2xl uppercase tracking-[0.06em] text-[#ff7b86]">
        {categoryLabel(track.requestType)}
      </p>

      <div className="mt-3 border border-white/10 bg-black/35 px-3 py-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
            Choreography
          </p>
          <p className="font-heading mt-1 line-clamp-2 text-lg uppercase tracking-[0.04em] text-white">
            {(track.lineDance?.name ?? "Not Applicable").toUpperCase()}
          </p>
        </div>

        <div className="my-3 h-px bg-white/10" />

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
            Also Known As
          </p>
          <p className="font-heading mt-1 line-clamp-2 text-lg uppercase tracking-[0.04em] text-white">
            {(track.lineDance?.alsoKnownAs || "NOT APPLICABLE").toUpperCase()}
          </p>
        </div>
      </div>
    </div>
  );
}

function QueueItem({
  track,
  index,
}: {
  track: PlaybackTrack;
  index: number;
}) {
  return (
    <article className="grid grid-cols-[46px_64px_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/10 px-3 py-3 last:border-b-0">
      <div className="font-heading text-center text-2xl text-[#c4202f]">
        {index + 1}
      </div>

      <AlbumArtwork
        track={track}
        className="aspect-square h-16 w-16 border border-white/10 object-cover"
      />

      <div className="min-w-0">
        <h3 className="truncate text-sm font-extrabold text-white">
          {track.trackName}
        </h3>
        <p className="mt-1 truncate text-xs text-white/55">
          {track.artistName}
        </p>
      </div>

      <div className="flex max-w-[180px] flex-col items-end gap-1.5 text-right">
        <span className="border border-[#c4202f]/55 bg-[#c4202f]/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.08em] text-[#ff9aa3]">
          {categoryLabel(track.requestType)}
        </span>

        {track.lineDance ? (
          <>
            <span className="max-w-[180px] truncate border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.06em] text-white/75">
              {track.lineDance.name}
            </span>
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.06em] text-white/60">
              {track.lineDance.isOriginalSong ? "Original" : "Song Swap"}
            </span>
          </>
        ) : null}
      </div>
    </article>
  );
}

type PhotoItem = {
  src: string;
  source: "house" | "submitted";
};

type ApprovedGuestPhoto = {
  id: string;
  imageUrl: string;
  createdAt: string;
};

type ApprovedPhotosResponse = {
  housePhotos?: ApprovedGuestPhoto[];
  submittedPhotos?: ApprovedGuestPhoto[];
  photos?: ApprovedGuestPhoto[];
  error?: string;
};

type PhotoSlideshowSettings = {
  houseDurationSeconds: number;
  guestDurationSeconds: number;
};

type PhotoSettingsResponse = {
  settings?: PhotoSlideshowSettings;
  error?: string;
};

const PHOTO_EVENT_SLUG = "big-iron";
const PHOTO_REFRESH_MS = 5000;
const DEFAULT_PHOTO_SETTINGS: PhotoSlideshowSettings = {
  houseDurationSeconds: 7,
  guestDurationSeconds: 7,
};

function shufflePhotos(items: string[]) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }

  return copy;
}

function buildAlternatingPhotoSequence(
  housePhotos: string[],
  submittedPhotos: string[]
): PhotoItem[] {
  // House photos always stay in their database/upload order.
  const orderedHouse = [...housePhotos];

  // Guest submissions are randomized for every slideshow cycle.
  const shuffledSubmitted = shufflePhotos(submittedPhotos);

  if (orderedHouse.length === 0 && shuffledSubmitted.length === 0) {
    return [];
  }

  if (orderedHouse.length === 0) {
    return shuffledSubmitted.map((src) => ({
      src,
      source: "submitted",
    }));
  }

  if (shuffledSubmitted.length === 0) {
    return orderedHouse.map((src) => ({
      src,
      source: "house",
    }));
  }

  const sequence: PhotoItem[] = [];
  const cycleLength = Math.max(
    orderedHouse.length,
    shuffledSubmitted.length
  );

  for (let index = 0; index < cycleLength; index += 1) {
    sequence.push({
      src: orderedHouse[index % orderedHouse.length],
      source: "house",
    });

    sequence.push({
      src: shuffledSubmitted[index % shuffledSubmitted.length],
      source: "submitted",
    });
  }

  return sequence;
}

function PhotoSlideshow() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [photoSettings, setPhotoSettings] =
    useState<PhotoSlideshowSettings>(DEFAULT_PHOTO_SETTINGS);

  const fadeTimeoutRef =
    useRef<number | null>(null);
  const displayTimeoutRef = useRef<number | null>(null);

  const photoSignatureRef = useRef("__uninitialized__");
  const housePhotosRef = useRef<string[]>([]);
  const submittedPhotosRef = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadApprovedPhotos() {
      try {
        const response = await fetch(
          `/api/photos/approved?event=${encodeURIComponent(
            PHOTO_EVENT_SLUG
          )}`,
          {
            cache: "no-store",
          }
        );

        const data =
          (await response.json()) as ApprovedPhotosResponse;

        if (!response.ok) {
          throw new Error(
            data.error ?? "Unable to load approved photos."
          );
        }

        const housePhotoRecords = data.housePhotos ?? [];
        const submittedPhotoRecords =
          data.submittedPhotos ?? data.photos ?? [];

        const housePhotos = housePhotoRecords
          .map((photo) => photo.imageUrl)
          .filter(
            (url): url is string =>
              typeof url === "string" && url.length > 0
          );

        const submittedPhotos = submittedPhotoRecords
          .map((photo) => photo.imageUrl)
          .filter(
            (url): url is string =>
              typeof url === "string" && url.length > 0
          );

        // Preserve house order, but treat guest order as irrelevant because
        // guest submissions are intentionally shuffled on the projector.
        const signature = [
          `house:${housePhotoRecords
            .map((photo) => photo.id)
            .join("|")}`,
          `submitted:${submittedPhotoRecords
            .map((photo) => photo.id)
            .sort()
            .join("|")}`,
        ].join("::");

        if (
          cancelled ||
          signature === photoSignatureRef.current
        ) {
          return;
        }

        photoSignatureRef.current = signature;
        housePhotosRef.current = housePhotos;
        submittedPhotosRef.current = submittedPhotos;

        setPhotos(
          buildAlternatingPhotoSequence(
            housePhotos,
            submittedPhotos
          )
        );
        setCurrentIndex(0);
        setVisible(true);
      } catch (photoError) {
        console.error(
          "Unable to refresh approved guest photos:",
          photoError
        );

        if (
          !cancelled &&
          photoSignatureRef.current === "__uninitialized__"
        ) {
          setPhotos([]);
        }
      }
    }

    async function loadPhotoSettings() {
      try {
        const response = await fetch("/api/photos/settings", {
          cache: "no-store",
        });

        const data =
          (await response.json()) as PhotoSettingsResponse;

        if (!response.ok || !data.settings) {
          throw new Error(
            data.error ?? "Unable to load photo timing."
          );
        }

        if (!cancelled) {
          setPhotoSettings(data.settings);
        }
      } catch (settingsError) {
        console.error(
          "Unable to refresh photo slideshow timing:",
          settingsError
        );
      }
    }

    void loadApprovedPhotos();
    void loadPhotoSettings();

    const refreshInterval = window.setInterval(() => {
      void loadApprovedPhotos();
      void loadPhotoSettings();
    }, PHOTO_REFRESH_MS);

    return () => {
      cancelled = true;
      window.clearInterval(refreshInterval);
    };
  }, []);

  const currentPhoto = photos[currentIndex] ?? null;

  useEffect(() => {
    if (!currentPhoto || photos.length <= 1) {
      return;
    }

    const durationSeconds =
      currentPhoto.source === "house"
        ? photoSettings.houseDurationSeconds
        : photoSettings.guestDurationSeconds;

    displayTimeoutRef.current = window.setTimeout(() => {
      setVisible(false);

      fadeTimeoutRef.current = window.setTimeout(() => {
        const nextIndex = currentIndex + 1;

        if (nextIndex >= photos.length) {
          // Start a fresh cycle. House photos remain in the exact same order,
          // while guest submissions receive a new randomized order.
          const nextSequence = buildAlternatingPhotoSequence(
            housePhotosRef.current,
            submittedPhotosRef.current
          );

          setPhotos(nextSequence);
          setCurrentIndex(0);
        } else {
          setCurrentIndex(nextIndex);
        }

        setVisible(true);
      }, 650);
    }, durationSeconds * 1000);

    return () => {
      if (displayTimeoutRef.current) {
        window.clearTimeout(displayTimeoutRef.current);
      }

      if (fadeTimeoutRef.current) {
        window.clearTimeout(fadeTimeoutRef.current);
      }
    };
  }, [
    currentIndex,
    currentPhoto,
    photoSettings.guestDurationSeconds,
    photoSettings.houseDurationSeconds,
    photos.length,
  ]);

  if (!currentPhoto) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#080808] text-center">
        <div>
          <p className="font-heading text-5xl uppercase tracking-[0.1em] text-white/25">
            Photos
          </p>
          <div className="mx-auto mt-4 h-px w-24 bg-[#c4202f]/50" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-black p-2">
      <img
        src={currentPhoto.src}
        alt={
          currentPhoto.source === "submitted"
            ? "Submitted Big Iron photo"
            : "Big Iron photo"
        }
        className={`h-full w-full border border-white/15 bg-black object-contain transition-opacity duration-700 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

function getPlaybackSignature(playback: PlaybackResponse): string {
  const nowPlayingId = playback.nowPlaying?.spotifyTrackId ?? "none";
  const upcomingIds = playback.upcoming
    .slice(0, 4)
    .map((track) => track.spotifyTrackId)
    .join("|");

  return `${nowPlayingId}:${upcomingIds}`;
}

function AmbienceVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [needsPlay, setNeedsPlay] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let active = true;
    video.muted = true;
    void video.play().catch(() => { if (active) setNeedsPlay(true); });
    return () => { active = false; };
  }, [src]);
  return <div className="relative h-full w-full bg-black">
    <video ref={ref} src={src} autoPlay loop muted playsInline preload="auto" className="h-full w-full object-contain" onPlaying={() => setNeedsPlay(false)} onError={() => setFailed(true)} />
    {failed ? <div role="alert" className="absolute inset-0 grid place-items-center bg-black/90 p-6 text-center text-white/70">Unable to play this video. Choose another MP4 or WebM in Display Settings.</div> : needsPlay ? <button type="button" className="absolute inset-0 m-auto h-12 w-44 border border-white/30 bg-black/80 text-white" onClick={() => { void ref.current?.play().catch(() => setNeedsPlay(true)); }}>Play ambience</button> : null}
  </div>;
}

export default function NowPlayingPage({ christmas = false }: { christmas?: boolean } = {}) {
  const [playback, setPlayback] = useState<PlaybackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queueAnimation, setQueueAnimation] =
    useState<QueueAnimation>("idle");
  const [nowPlayingTransitioning, setNowPlayingTransitioning] =
    useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ambienceUrl, setAmbienceUrl] = useState("");
  const [ambienceDraft, setAmbienceDraft] = useState("");
  const [localVideo, setLocalVideo] = useState<{url: string; name: string} | null>(null);
  const [ambienceError, setAmbienceError] = useState("");
  const ambienceSource = localVideo?.url || ambienceUrl;
  useEffect(() => {
    if (!christmas) return;
    try {
      const saved = localStorage.getItem("big-iron-christmas-ambience-url") || "";
      setAmbienceUrl(saved);
      setAmbienceDraft(saved);
    } catch {}
  }, [christmas]);
  useEffect(() => {
    const url = localVideo?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [localVideo]);
  function saveAmbienceUrl() {
    const value = ambienceDraft.trim();
    if (value && !/^https?:\/\//i.test(value) && !/^\/(?!\/)/.test(value)) {
      setAmbienceError("Use a direct HTTP(S) video URL, or select a local video.");
      return;
    }
    setLocalVideo(null);
    setAmbienceUrl(value);
    setAmbienceError("");
    try { localStorage.setItem("big-iron-christmas-ambience-url", value); } catch {}
  }
  const [pageScale, setPageScale] = useState<PageScale>(1);
  const [fontSize, setFontSize] = useState<FontSize>(16);
  const [boxVisibility, setBoxVisibility] = useState<BoxVisibility>({
    nowPlaying: true,
    queue: true,
    photo: true,
    qr: true,
  });

  const playbackRef = useRef<PlaybackResponse | null>(null);
  const transitionTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const slideInTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  async function loadPlayback() {
    try {
      const response = await fetch("/api/spotify/queue", {
        cache: "no-store",
      });

      const data = (await response.json()) as
        | PlaybackResponse
        | { error?: string };

      if (!response.ok) {
        throw new Error(
          "error" in data
            ? data.error ?? "Unable to load Spotify playback."
            : "Unable to load Spotify playback."
        );
      }

      const newPlayback = data as PlaybackResponse;
      const oldPlayback = playbackRef.current;

      if (!oldPlayback) {
        playbackRef.current = newPlayback;
        setPlayback(newPlayback);
        setLoading(false);
        setError("");
        return;
      }

      if (getPlaybackSignature(oldPlayback) === getPlaybackSignature(newPlayback)) {
        playbackRef.current = newPlayback;
        setPlayback(newPlayback);
        setLoading(false);
        setError("");
        return;
      }

      setQueueAnimation("slide-out");
      setNowPlayingTransitioning(true);

      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }

      if (slideInTimeoutRef.current) {
        clearTimeout(slideInTimeoutRef.current);
      }

      transitionTimeoutRef.current = setTimeout(() => {
        playbackRef.current = newPlayback;
        setPlayback(newPlayback);
        setQueueAnimation("slide-in");

        slideInTimeoutRef.current = setTimeout(() => {
          setQueueAnimation("idle");
          setNowPlayingTransitioning(false);
        }, 40);
      }, 400);

      setLoading(false);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load Spotify playback."
      );
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedPageScale = Number(window.localStorage.getItem("now-playing-page-scale"));
    const savedFontSize = Number(window.localStorage.getItem("now-playing-font-size"));
    const savedBoxes = window.localStorage.getItem("now-playing-boxes");

    if ([0.75, 0.85, 1, 1.1].includes(savedPageScale)) {
      setPageScale(savedPageScale as PageScale);
    }

    if ([14, 16, 18, 20].includes(savedFontSize)) {
      setFontSize(savedFontSize as FontSize);
    }

    if (savedBoxes) {
      try {
        setBoxVisibility(JSON.parse(savedBoxes) as BoxVisibility);
      } catch {
        // Ignore invalid saved settings.
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("now-playing-page-scale", String(pageScale));
  }, [pageScale]);

  useEffect(() => {
    window.localStorage.setItem("now-playing-boxes", JSON.stringify(boxVisibility));
  }, [boxVisibility]);

  useEffect(() => {
    const originalFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = `${fontSize}px`;
    window.localStorage.setItem("now-playing-font-size", String(fontSize));

    return () => {
      document.documentElement.style.fontSize = originalFontSize;
    };
  }, [fontSize]);

  useEffect(() => {
    void loadPlayback();

    const interval = window.setInterval(() => {
      void loadPlayback();
    }, 5000);

    return () => {
      window.clearInterval(interval);

      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }

      if (slideInTimeoutRef.current) {
        clearTimeout(slideInTimeoutRef.current);
      }
    };
  }, []);

  const queueAnimationClass =
    queueAnimation === "slide-out"
      ? "-translate-y-5 opacity-0"
      : queueAnimation === "slide-in"
        ? "translate-y-5 opacity-0"
        : "translate-y-0 opacity-100";

  const nowPlaying = playback?.nowPlaying ?? null;
  const upcoming = playback?.upcoming.slice(0, 4) ?? [];


  return (
    <main className="relative h-[100dvh] overflow-hidden bg-black text-white">
      <div
        className="origin-top-left p-3 sm:p-4"
        style={{
          width: `${100 / pageScale}%`,
          height: `${100 / pageScale}%`,
          transform: `scale(${pageScale})`,
        }}
      >
        <div className="grid h-full min-h-0 grid-cols-[36%_64%] gap-3">
        {/* LEFT COLUMN */}
        <section className="grid min-h-0 grid-rows-[31%_18%_minmax(0,1fr)] gap-3">
          {/* Album art + song tags */}
          {boxVisibility.nowPlaying ? (
          <div
            className={`grid min-h-0 grid-cols-[50%_50%] overflow-hidden border border-white/10 bg-[#0d0d0d] transition-all duration-400 ${
              nowPlayingTransitioning
                ? "-translate-x-4 opacity-0"
                : "translate-x-0 opacity-100"
            }`}
          >
            <div className="flex min-h-0 items-center justify-center border-r border-[#c4202f]/45 bg-black">
              {nowPlaying ? (
                <AlbumArtwork
                  track={nowPlaying}
                  className="aspect-square max-h-full w-full object-cover"
                />
              ) : (
                <EmptyArtwork className="aspect-square max-h-full w-full" />
              )}
            </div>

            <div className="flex min-h-0 flex-col justify-center gap-3 p-3">
              {nowPlaying ? (
                <>
<SongTags track={nowPlaying} />
                </>
              ) : (
                <div className="text-center">
                  <p className="font-heading text-3xl uppercase text-white/35">
                    Waiting
                  </p>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-white/25">
                    Song details appear here
                  </p>
                </div>
              )}
            </div>
          </div>
          ) : <div />}

          {/* Song information */}
          {boxVisibility.nowPlaying ? (
          <div
            className={`flex min-h-0 flex-col justify-center overflow-hidden border border-[#c4202f]/45 bg-[#0d0d0d] px-5 transition-all duration-400 ${
              nowPlayingTransitioning
                ? "-translate-x-4 opacity-0"
                : "translate-x-0 opacity-100"
            }`}
          >
            <p className="font-heading text-base uppercase tracking-[0.18em] text-[#c4202f]">
              Now Playing
            </p>

            {nowPlaying ? (
              <>
                <h1 className="mt-1 line-clamp-1 text-2xl font-black leading-tight text-white xl:text-3xl">
                  {nowPlaying.trackName}
                </h1>
                <p className="mt-1 truncate text-base text-white/60">
                  {nowPlaying.artistName}
                </p>
                {nowPlaying.albumName ? (
                  <p className="mt-1 truncate text-xs text-white/35">
                    {nowPlaying.albumName}
                  </p>
                ) : null}
              </>
            ) : (
              <h1 className="mt-2 font-heading text-3xl uppercase tracking-[0.05em] text-white/30">
                Nothing is playing
              </h1>
            )}
          </div>
          ) : <div />}

          {/* Queue */}
          {boxVisibility.queue ? (
          <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden border border-white/10 bg-[#0d0d0d]">
            <div className="flex items-center justify-between border-b border-[#c4202f]/45 px-4 py-3">
              <h2 className="font-heading text-2xl uppercase tracking-[0.08em] text-white">
                Queue
              </h2>
              <span className="text-[10px] font-black uppercase tracking-[0.15em] text-white/35">
                Up Next
              </span>
            </div>

            <div
              className={`min-h-0 overflow-hidden transition-all duration-400 ${queueAnimationClass}`}
            >
              {upcoming.length > 0 ? (
                upcoming.map((track, index) => (
                  <QueueItem
                    key={`${track.spotifyTrackId}-${index}`}
                    track={track}
                    index={index}
                  />
                ))
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center">
                  <div>
                    <p className="font-heading text-3xl uppercase tracking-[0.08em] text-white/30">
                      Queue Empty
                    </p>
                    <p className="mt-2 text-xs text-white/30">
                      Upcoming songs will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          ) : <div />}
        </section>

        {/* RIGHT COLUMN - ACTION BAR + PHOTO WALL */}
        <section className="grid min-h-0 grid-rows-[18%_minmax(0,1fr)] gap-3">
          {/* Request / photo submission bar */}
          <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_170px] overflow-hidden border border-[#c4202f]/45 bg-[#0d0d0d] xl:grid-cols-[minmax(0,1fr)_190px]">
            <div className="flex min-w-0 items-center justify-center px-6 text-center">
              <p className="font-heading text-2xl uppercase tracking-[0.1em] text-white xl:text-3xl">
                Request a Song {(!christmas || !ambienceSource) && <><span className="mx-3 text-[#c4202f]">•</span> Submit a Photo</>}
              </p>
            </div>

            {boxVisibility.qr ? (
              <aside className="flex min-h-0 items-center justify-center border-l border-[#c4202f]/45 bg-black p-2">
                <div className="aspect-square w-full max-h-full bg-black p-1.5">
                  <img
                    src="/REQUEST_A_SONG.png"
                    alt="QR code to request a song and submit a photo"
                    className="h-full w-full object-contain"
                  />
                </div>
              </aside>
            ) : null}
          </div>

          {/* Photos */}
          <div className="relative min-h-0 overflow-hidden border border-[#c4202f]/45 bg-black">
            {boxVisibility.photo ? (
              christmas && ambienceSource ? <AmbienceVideo key={ambienceSource} src={ambienceSource} /> : <PhotoSlideshow />
            ) : (
              <div className="h-full w-full bg-black" />
            )}
          </div>
        </section>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSettingsOpen((current) => !current)}
        className="fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center border border-white/20 bg-black/80 text-xl text-white shadow-xl backdrop-blur"
        aria-label="Display settings"
      >
        ⚙
      </button>

      {settingsOpen ? (
        <aside className="fixed bottom-20 right-6 z-40 max-h-[calc(100dvh-6rem)] overflow-y-auto w-72 border border-[#c4202f]/55 bg-[#0d0d0d]/95 p-4 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl uppercase tracking-[0.08em]">
              Display Settings
            </h2>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="flex h-8 w-8 items-center justify-center border border-white/15 bg-white/5 text-lg"
              aria-label="Close settings"
            >
              ×
            </button>
          </div>

          <div className="mt-5">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">
              Page Zoom
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {([
                [0.75, "75%"],
                [0.85, "85%"],
                [1, "100%"],
                [1.1, "110%"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPageScale(value)}
                  className={`min-h-10 border text-sm font-black ${
                    pageScale === value
                      ? "border-[#c4202f] bg-[#c4202f] text-white"
                      : "border-white/15 bg-white/5 text-white/65"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">
              Font Size
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {([14, 16, 18, 20] as FontSize[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFontSize(value)}
                  className={`min-h-10 border text-sm font-black ${
                    fontSize === value
                      ? "border-[#c4202f] bg-[#c4202f] text-white"
                      : "border-white/15 bg-white/5 text-white/65"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">
              Show / Hide Boxes
            </p>

            <div className="mt-2 grid gap-2">
              {([
                ["nowPlaying", "Now Playing"],
                ["queue", "Queue"],
                ["photo", christmas && ambienceSource ? "Ambience Video" : "Photo Wall"],
                ["qr", "QR Code"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setBoxVisibility((current) => ({
                      ...current,
                      [key]: !current[key],
                    }))
                  }
                  className="flex min-h-11 items-center justify-between border border-white/15 bg-white/5 px-3 text-left"
                >
                  <span className="text-sm font-bold text-white">{label}</span>
                  <span
                    className={`px-2 py-1 text-[10px] font-black uppercase ${
                      boxVisibility[key]
                        ? "bg-[#c4202f] text-white"
                        : "bg-white/10 text-white/45"
                    }`}
                  >
                    {boxVisibility[key] ? "Shown" : "Hidden"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {christmas && <section className="mt-5 border-t border-white/15 pt-4">
            <h3 className="font-heading text-xl uppercase tracking-[0.08em]">Ambience Video</h3>
            <p className="mt-1 text-xs text-white/60">Plays muted on repeat in the photo wall. Choose a file or use a direct video URL.</p>
            <label className="mt-3 block text-xs font-bold" htmlFor="ambience-file">Local video (this session)</label>
            <input id="ambience-file" type="file" accept="video/*,.mp4,.webm" className="mt-1 w-full text-xs text-white/80" onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (!file) return;
              setLocalVideo({ url: URL.createObjectURL(file), name: file.name });
              setAmbienceError("");
              event.currentTarget.value = "";
            }} />
            {localVideo && <p className="mt-1 truncate text-xs text-white/70" title={localVideo.name}>{localVideo.name}</p>}
            <label className="mt-3 block text-xs font-bold" htmlFor="ambience-url">Direct video URL</label>
            <input id="ambience-url" type="url" value={ambienceDraft} onChange={(event) => setAmbienceDraft(event.target.value)} placeholder="https://.../ambience.mp4" className="mt-1 w-full border border-white/20 bg-black p-2 text-xs text-white" />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={saveAmbienceUrl} className="border border-[#c4202f] bg-[#c4202f] p-2 text-xs font-bold">Use URL</button>
              <button type="button" onClick={() => { setLocalVideo(null); setAmbienceDraft(""); setAmbienceUrl(""); setAmbienceError(""); try {localStorage.removeItem("big-iron-christmas-ambience-url");} catch {} }} className="border border-white/20 p-2 text-xs font-bold">Restore photos</button>
            </div>
            {ambienceError && <p role="alert" className="mt-2 text-xs text-red-300">{ambienceError}</p>}
          </section>}

          <button
            type="button"
            onClick={() => {
              setPageScale(1);
              setFontSize(16);
              setBoxVisibility({
                nowPlaying: true,
                queue: true,
                photo: true,
                qr: true,
              });
            }}
            className="font-heading mt-5 w-full border border-white/15 bg-white/5 px-4 py-3 text-lg uppercase tracking-[0.08em] text-white"
          >
            Reset Display
          </button>
        </aside>
      ) : null}

      {loading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
          <p className="font-heading text-4xl uppercase tracking-[0.1em] text-white/50">
            Loading Playback
          </p>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-6">
          <div className="w-full max-w-lg border border-[#c4202f] bg-[#130608] p-8 text-center">
            <p className="font-heading text-4xl uppercase tracking-[0.08em]">
              Playback Unavailable
            </p>
            <p className="mt-3 text-sm text-white/55">{error}</p>
            <button
              type="button"
              onClick={() => void loadPlayback()}
              className="font-heading mt-6 border border-[#c4202f] bg-[#c4202f] px-6 py-3 text-xl uppercase tracking-[0.08em] text-white"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}