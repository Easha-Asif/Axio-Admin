"use client";

import { KeyboardEvent, PointerEvent, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { PlayerIcon, PlayerIconName } from "./PlayerIcon";
import { VideoThumbnail } from "./VideoThumbnail";

/**
 * Web version of the AXIO mobile app's PremiumVideoPlayer: same layout, icons,
 * colours, speeds and gestures. Keep the two in step.
 */

const SPEEDS = [0.5, 1, 1.5, 2, 2.5, 3];
const SEEK_STEP = 10;
const HIDE_AFTER_MS = 3000;
const DOUBLE_TAP_MS = 300;

interface Props {
    /** Resolves to a playable link. Called again on Retry, because links expire. */
    loadUrl: (signal: AbortSignal) => Promise<string>;
    thumbnail: string | null;
    title: string;
    /** Seconds, shown until the file reports its own duration. */
    duration: number;
}

function formatTime(seconds: number): string {
    const s = Math.floor(seconds);
    const pad = (n: number) => String(n).padStart(2, "0");
    const rest = `${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    return s >= 3600 ? `${Math.floor(s / 3600)}:${rest}` : rest;
}

const clamp = (n: number, max: number) => Math.min(Math.max(n, 0), max);

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-white";

function IconButton({ icon, label, onClick, children }: { icon: PlayerIconName; label: string; onClick: () => void; children?: ReactNode }) {
    return (
        <button type="button" aria-label={label} title={label} onClick={onClick} className={`flex shrink-0 cursor-pointer items-center gap-[3px] rounded-[8px] p-[4px] text-[11px] font-bold text-white @[400px]:p-[8px] ${FOCUS}`}>
            <PlayerIcon name={icon} className="size-[20px] @[400px]:size-[22px]" />
            {children}
        </button>
    );
}

function CircleButton({ icon, label, onClick, filled = false }: { icon: PlayerIconName; label: string; onClick: () => void; filled?: boolean }) {
    return (
        <button type="button" aria-label={label} title={label} onClick={onClick} className={`cursor-pointer rounded-full p-[6px] text-white @[400px]:p-[8px] ${FOCUS} ${filled ? "bg-[#3C83F6]" : "bg-black/35"}`}>
            <PlayerIcon name={icon} className={filled ? "size-[32px] @[400px]:size-[46px]" : "size-[24px] @[400px]:size-[30px]"} />
        </button>
    );
}

const Spinner = ({ className = "size-[44px]" }: { className?: string }) => (
    <span role="status" aria-label="Loading video" className={`pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 ${className}`}>
        <span className="block size-full animate-spin rounded-full border-[2.4px] border-white border-t-transparent" />
    </span>
);

export default function PremiumVideoPlayer({ loadUrl, thumbnail, title, duration: knownDuration }: Props) {
    const root = useRef<HTMLDivElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const hideTimer = useRef<number>(undefined);
    const feedbackTimer = useRef<number>(undefined);
    const lastTap = useRef({ at: 0, side: 0 });
    const pointerType = useRef("mouse");
    /** Where to pick up, and whether to play, once a retried link has loaded. */
    const resume = useRef({ at: 0, play: false });
    const loadUrlRef = useRef(loadUrl);
    loadUrlRef.current = loadUrl;

    const [attempt, setAttempt] = useState(0);
    const [url, setUrl] = useState<string | null>(null);
    const [linkFailed, setLinkFailed] = useState(false);
    const [playbackFailed, setPlaybackFailed] = useState(false);
    const [started, setStarted] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [buffering, setBuffering] = useState(false);
    const [position, setPosition] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [duration, setDuration] = useState(knownDuration);
    const [muted, setMuted] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [cover, setCover] = useState(false);
    const [fullScreen, setFullScreen] = useState(false);
    const [scrubbing, setScrubbing] = useState(false);
    const [speedMenu, setSpeedMenu] = useState(false);
    const [chrome, setChrome] = useState(true);
    const [feedback, setFeedback] = useState<-1 | 0 | 1>(0);

    useEffect(() => {
        const request = new AbortController();
        setUrl(null);
        setLinkFailed(false);
        setPlaybackFailed(false);
        loadUrlRef.current(request.signal).then(
            (link) => { if (!request.signal.aborted) setUrl(link); },
            (e) => {
                if (request.signal.aborted) return;
                console.warn("Couldn't get the video link:", e);
                setLinkFailed(true);
            }
        );
        return () => request.abort();
    }, [attempt]);

    useEffect(() => {
        const onChange = () => setFullScreen(!!root.current && document.fullscreenElement === root.current);
        document.addEventListener("fullscreenchange", onChange);
        return () => {
            document.removeEventListener("fullscreenchange", onChange);
            clearTimeout(hideTimer.current);
            clearTimeout(feedbackTimer.current);
        };
    }, []);

    /** Shows the controls, then hides them after 3 seconds without activity. */
    const wake = useCallback(() => {
        setChrome(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = window.setTimeout(() => setChrome(false), HIDE_AFTER_MS);
    }, []);
    // They only stay hidden while the video plays by itself.
    const chromeVisible = chrome || !playing || scrubbing || speedMenu;

    const play = () => {
        // Rejects when interrupted by a pause; real failures arrive through onError.
        video.current?.play().catch(() => { });
    };

    const togglePlay = () => {
        const v = video.current;
        if (!v) return;
        if (v.paused) play(); // Starts over by itself after the end.
        else v.pause();
        wake();
    };

    const seekTo = (seconds: number) => {
        const v = video.current;
        if (!v) return;
        const target = clamp(seconds, duration);
        v.currentTime = target;
        setPosition(target);
    };

    const skip = (side: -1 | 1) => {
        const v = video.current;
        if (!v) return;
        seekTo(v.currentTime + side * SEEK_STEP);
        setFeedback(side);
        clearTimeout(feedbackTimer.current);
        feedbackTimer.current = window.setTimeout(() => setFeedback(0), 550);
        wake();
    };

    const toggleMute = () => {
        const v = video.current;
        if (v) v.muted = !v.muted;
        wake();
    };

    const toggleFullScreen = async () => {
        wake();
        if (document.fullscreenElement) return document.exitFullscreen().catch(() => { });
        const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
        if (!root.current?.requestFullscreen) return v?.webkitEnterFullscreen?.(); // iPhone: only the system player can go full screen.
        try {
            await root.current.requestFullscreen();
            // Phones: turn sideways for horizontal videos, as the app does.
            if (v && v.videoWidth >= v.videoHeight) await (screen.orientation as any)?.lock?.("landscape");
        } catch { /* Refused, or a device that can't rotate. */ }
    };

    const pickSpeed = (value: number) => {
        if (video.current) video.current.playbackRate = value;
        closeSpeedMenu();
    };

    const closeSpeedMenu = () => {
        setSpeedMenu(false);
        root.current?.focus({ preventScroll: true });
        wake();
    };

    const retry = () => {
        resume.current = { at: position, play: started };
        setAttempt((n) => n + 1);
    };

    // Mouse click = play/pause. Tap = show/hide controls. Double click or tap = skip 10 seconds.
    const onSurface = (side: -1 | 1) => {
        const now = Date.now();
        const isDouble = lastTap.current.side === side && now - lastTap.current.at < DOUBLE_TAP_MS;
        lastTap.current = { at: now, side };
        if (pointerType.current === "mouse") togglePlay();
        else if (chromeVisible) setChrome(false);
        else wake();
        if (isDouble) skip(side);
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && speedMenu) {
            e.stopPropagation(); // Don't also leave the review.
            return closeSpeedMenu();
        }
        if (!url || playbackFailed || speedMenu || e.ctrlKey || e.metaKey || e.altKey) return;
        const onButton = !!(e.target as HTMLElement).closest("button");
        const action = {
            " ": onButton ? undefined : togglePlay,
            k: togglePlay,
            m: toggleMute,
            f: toggleFullScreen,
            ArrowLeft: () => skip(-1),
            ArrowRight: () => skip(1),
        }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
        wake();
        if (!action) return;
        e.preventDefault();
        if (!e.repeat || e.key.startsWith("Arrow")) action();
    };

    const scrubPosition = (e: PointerEvent<HTMLDivElement>) => {
        const { left, width } = e.currentTarget.getBoundingClientRect();
        return width ? clamp((e.clientX - left) / width, 1) * duration : 0;
    };

    const percent = (seconds: number) => `${duration > 0 ? clamp(seconds / duration, 1) * 100 : 0}%`;
    const ended = duration > 0 && position >= duration - 0.05;

    return (
        <div
            ref={root}
            role="group"
            aria-label={`Video player: ${title}`}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            onPointerDownCapture={(e) => { pointerType.current = e.pointerType; }}
            onPointerMove={(e) => { if (e.pointerType === "mouse") wake(); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setChrome(false); }}
            className={`@container relative w-full touch-manipulation overflow-hidden bg-black text-white outline-none select-none ${fullScreen ? "h-full" : "aspect-video rounded-[12px] border border-[#1E2433]"} ${chromeVisible ? "" : "cursor-none"}`}
        >
            {url && (
                <video
                    ref={video}
                    src={url}
                    playsInline
                    preload="metadata"
                    className={`absolute inset-0 size-full ${cover ? "object-cover" : "object-contain"}`}
                    onLoadedMetadata={(e) => {
                        const v = e.currentTarget;
                        if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
                        v.playbackRate = speed;
                        v.muted = muted;
                        if (resume.current.at > 0) v.currentTime = resume.current.at;
                        if (resume.current.play) play();
                        resume.current = { at: 0, play: false };
                    }}
                    onPlay={() => { setPlaying(true); wake(); }}
                    onPlaying={() => { setStarted(true); setBuffering(false); }}
                    onPause={() => setPlaying(false)}
                    onWaiting={() => setBuffering(true)}
                    onSeeking={() => setBuffering(true)}
                    onSeeked={() => setBuffering(false)}
                    onCanPlay={() => setBuffering(false)}
                    onTimeUpdate={(e) => { if (!scrubbing && !resume.current.at) setPosition(e.currentTarget.currentTime); }}
                    onProgress={(e) => {
                        const ranges = e.currentTarget.buffered;
                        setBuffered(ranges.length ? ranges.end(ranges.length - 1) : 0);
                    }}
                    onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
                    onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
                    onError={(e) => {
                        console.warn("Playback error:", e.currentTarget.error?.message);
                        setPlaying(false);
                        setBuffering(false);
                        setPlaybackFailed(true);
                    }}
                />
            )}

            {/* Covers the video only until playback starts, so it never shows beside vertical videos. */}
            {(!started || !url) && <VideoThumbnail src={thumbnail} />}

            {!url && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                    {linkFailed ? (
                        <button type="button" onClick={retry} className={`flex cursor-pointer flex-col items-center gap-[6px] rounded-[8px] p-3 text-[13px] font-medium ${FOCUS}`}>
                            <PlayerIcon name="refresh" className="size-[24px]" />
                            Couldn&apos;t load video. Tap to retry.
                        </button>
                    ) : <Spinner />}
                </div>
            )}

            {url && playbackFailed && (
                <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 px-3 text-center text-[13px] leading-[18px]">
                    <PlayerIcon name="wifi_off" className="size-[28px] @[400px]:size-[40px]" />
                    <p className="mt-[6px] @[400px]:mt-[10px]">Couldn&apos;t play this video.<br />Check your connection and try again.</p>
                    <button type="button" onClick={retry} className={`mt-[8px] flex cursor-pointer items-center gap-2 rounded-full bg-[#3C83F6] px-[18px] py-[8px] text-[14px] font-medium @[400px]:mt-[14px] ${FOCUS}`}>
                        <PlayerIcon name="refresh" className="size-[18px]" />
                        Retry
                    </button>
                </div>
            )}

            {url && !playbackFailed && (
                <>
                    <div className="absolute inset-0 flex">
                        {([-1, 1] as const).map((side) => <div key={side} data-side={side} className="flex-1" onClick={() => onSurface(side)} />)}
                    </div>

                    {feedback !== 0 && (
                        <div className={`pointer-events-none absolute inset-y-0 flex w-1/2 flex-col items-center justify-center gap-1 from-black/28 to-transparent text-[13px] font-semibold ${feedback === 1 ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"}`}>
                            <PlayerIcon name={feedback === 1 ? "fast_forward" : "fast_rewind"} className="size-[34px]" />
                            {feedback === 1 ? "+" : "-"}{SEEK_STEP}s
                        </div>
                    )}

                    {/* Rings the play button while the controls show. */}
                    {buffering && <Spinner className={chromeVisible ? "size-[54px] @[400px]:size-[72px]" : undefined} />}

                    <div
                        inert={!chromeVisible}
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-[220ms] [&_button]:pointer-events-auto ${chromeVisible ? "" : "opacity-0"}`}
                        style={{ background: "linear-gradient(to bottom, rgba(0,0,0,.45) 0%, transparent 28%, transparent 68%, rgba(0,0,0,.55) 100%)" }}
                    >
                        <div className="absolute inset-x-0 top-0 flex items-center px-[8px] pt-[2px] @[400px]:pt-[8px]">
                            {fullScreen && <IconButton icon="arrow_back_ios" label="Exit full screen" onClick={toggleFullScreen} />}
                            <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</p>
                            <IconButton icon="speed" label="Playback speed" onClick={() => setSpeedMenu(true)}>{speed !== 1 && `${speed}x`}</IconButton>
                            <IconButton icon={cover ? "crop_free" : "fit_screen"} label={cover ? "Fit whole video" : "Fill the player"} onClick={() => { setCover(!cover); wake(); }} />
                        </div>

                        <div className="absolute top-1/2 left-1/2 flex -translate-1/2 items-center gap-[28px]">
                            <CircleButton icon="replay_10" label="Back 10 seconds" onClick={() => skip(-1)} />
                            <CircleButton filled icon={playing ? "pause" : ended ? "replay" : "play_arrow"} label={playing ? "Pause" : ended ? "Replay" : "Play video"} onClick={togglePlay} />
                            <CircleButton icon="forward_10" label="Forward 10 seconds" onClick={() => skip(1)} />
                        </div>

                        <div className="absolute inset-x-0 bottom-0 px-[12px] @[400px]:pb-[8px]">
                            <div
                                role="slider"
                                tabIndex={0}
                                aria-label="Seek"
                                aria-valuemin={0}
                                aria-valuemax={Math.round(duration)}
                                aria-valuenow={Math.round(position)}
                                aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
                                onPointerDown={(e) => {
                                    if (e.button !== 0) return;
                                    e.currentTarget.setPointerCapture(e.pointerId);
                                    setScrubbing(true);
                                    setPosition(scrubPosition(e));
                                }}
                                onPointerMove={(e) => { if (scrubbing) setPosition(scrubPosition(e)); }}
                                onPointerUp={(e) => {
                                    if (!scrubbing) return;
                                    setScrubbing(false);
                                    seekTo(scrubPosition(e));
                                    wake();
                                }}
                                onPointerCancel={() => setScrubbing(false)}
                                className={`pointer-events-auto relative flex h-[20px] cursor-pointer touch-none items-center rounded-[4px] @[400px]:h-[28px] ${FOCUS}`}
                            >
                                <span className="h-[3.5px] w-full rounded-[2px] bg-white/28" />
                                <span className="absolute left-0 h-[3.5px] rounded-[2px] bg-white/50" style={{ width: percent(buffered) }} />
                                <span className="absolute left-0 h-[3.5px] rounded-[2px] bg-[#3C83F6]" style={{ width: percent(position) }} />
                                <span
                                    className={`absolute rounded-full bg-[#3C83F6] ${scrubbing ? "size-[16px]" : "size-[12px]"}`}
                                    style={{ left: percent(position), transform: `translateX(-${percent(position)})` }}
                                />
                            </div>
                            <div className="flex items-center">
                                <span className="flex-1 text-[12px] tabular-nums">{formatTime(position)} / {formatTime(duration)}</span>
                                <IconButton icon={muted ? "volume_off" : "volume_up"} label={muted ? "Unmute" : "Mute"} onClick={toggleMute} />
                                <IconButton icon={fullScreen ? "fullscreen_exit" : "fullscreen"} label={fullScreen ? "Exit full screen" : "Full screen"} onClick={toggleFullScreen} />
                            </div>
                        </div>
                    </div>

                    {speedMenu && (
                        <div className="absolute inset-0 flex items-end bg-black/55" onClick={closeSpeedMenu}>
                            <div role="menu" aria-label="Playback speed" onClick={(e) => e.stopPropagation()} className="max-h-[85%] w-full overflow-y-auto rounded-t-[20px] bg-[#161616] pb-2">
                                <p className="px-[20px] pt-[18px] pb-[8px] text-[16px] font-bold">Playback speed</p>
                                {SPEEDS.map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={value === speed}
                                        autoFocus={value === speed}
                                        onClick={() => pickSpeed(value)}
                                        className="flex h-[44px] w-full cursor-pointer items-center justify-between px-[20px] text-[15px] outline-none hover:bg-white/5 focus-visible:bg-white/10"
                                    >
                                        {value === 1 ? "Normal" : `${value}x`}
                                        {value === speed && <PlayerIcon name="check" className="size-[24px] text-[#3C83F6]" />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
