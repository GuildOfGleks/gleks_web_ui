import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GOG_CONFIG, gogWarnIfUnnamed } from '@guildofgleks/ui/shared';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

/** Built-in defaults, used when `GOG_CONFIG.labels` leaves them unset. */
const DEFAULT_LABELS = {
  videoPlay: 'Play',
  videoPause: 'Pause',
  videoSeek: 'Seek',
  videoTime: (time: string, duration: string) => `${time} of ${duration}`,
  videoMute: 'Mute',
  videoUnmute: 'Unmute',
  videoVolume: 'Volume',
  videoCaptions: 'Captions',
  videoCaptionsOff: 'Off',
  videoSpeed: 'Playback speed',
  videoFullscreen: 'Full screen',
  videoExitFullscreen: 'Exit full screen',
  videoError: 'The video cannot be played.',
};

const SEEK_SECONDS = 5;
const VOLUME_STEP = 0.1;
/** How long a still pointer leaves the controls over a full-screen video. */
const IDLE_MS = 3000;
/** `HTMLMediaElement`'s constants, which the server does not have. */
const HAVE_FUTURE_DATA = 3;
const NETWORK_NO_SOURCE = 3;

/** The iPhone puts only the video itself on the full screen, under its own name. */
type IosVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

interface State {
  readonly paused: boolean;
  readonly time: number;
  readonly duration: number;
  readonly buffered: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly rate: number;
  readonly waiting: boolean;
  readonly failed: boolean;
}

/**
 * A `<video>` with the library's own controls: play, seek, volume, captions, speed and full screen.
 *
 * ```html
 * <gog-video-player src="tour.mp4" poster="tour.jpg" ariaLabel="A tour of the building" />
 *
 * <gog-video-player ariaLabel="A tour of the building">
 *   <source src="tour.webm" type="video/webm" />
 *   <source src="tour.mp4" type="video/mp4" />
 *   <track kind="captions" src="tour.en.vtt" srclang="en" label="English" default />
 * </gog-video-player>
 * ```
 *
 * The bar stands under the picture, so it hides neither the picture nor its captions; on the full
 * screen it lies over it and goes away while the video plays.
 */
@Component({
  selector: 'gog-video-player',
  imports: [GogIconComponent, GogSpinnerComponent],
  templateUrl: './video-player.component.html',
  styleUrl: './video-player.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogVideoPlayerComponent {
  /** The file. With several formats put `<source>` elements inside instead. */
  readonly src = input<string | undefined>(undefined);
  /** The picture shown before the video plays. */
  readonly poster = input<string | undefined>(undefined);
  /** Names the player, e.g. "A tour of the building". */
  readonly ariaLabel = input('');
  /** Playback speeds to choose from; one or none hides the choice. */
  readonly playbackRates = input<readonly number[]>([0.5, 0.75, 1, 1.25, 1.5, 2]);

  // The native attributes, under their own names.
  readonly preload = input<'none' | 'metadata' | 'auto'>('metadata');
  readonly loop = input(false, { transform: booleanAttribute });
  readonly muted = input(false, { transform: booleanAttribute });
  /** Browsers allow it only together with `muted`. */
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Needed for a `<track>` from another origin. */
  readonly crossorigin = input<'anonymous' | 'use-credentials' | undefined>(undefined);

  readonly gogPlay = output<void>();
  readonly gogPause = output<void>();
  readonly gogEnded = output<void>();

  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root');
  private readonly element = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected readonly labels = {
    ...DEFAULT_LABELS,
    ...Object.fromEntries(
      Object.entries(inject(GOG_CONFIG).labels ?? {}).filter(([, label]) => label !== undefined),
    ),
  } as typeof DEFAULT_LABELS;

  protected readonly state = signal<State>({
    paused: true,
    time: 0,
    duration: 0,
    buffered: 0,
    volume: 1,
    muted: false,
    rate: 1,
    waiting: false,
    failed: false,
  });
  /** The captions offered, and which one shows; -1 is none. */
  protected readonly tracks = signal<readonly string[]>([]);
  protected readonly track = signal(-1);
  protected readonly fullscreen = signal(false);
  protected readonly canFullscreen = signal(true);
  /** Played at least once: before that the big button stands over the poster. */
  protected readonly started = signal(false);
  private readonly idle = signal(false);
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private sourceTimer: ReturnType<typeof setTimeout> | undefined;
  private noSource = false;

  protected readonly silent = computed(() => this.state().muted || this.state().volume === 0);
  protected readonly hideBar = computed(
    () => this.fullscreen() && this.idle() && !this.state().paused,
  );
  protected readonly played = computed(() => percent(this.state().time, this.state().duration));
  protected readonly loaded = computed(() => percent(this.state().buffered, this.state().duration));
  protected readonly clock = computed(() => {
    const { time, duration } = this.state();
    return { time: formatTime(time, duration), duration: formatTime(duration, duration) };
  });

  constructor() {
    const stop = new AbortController();
    inject(DestroyRef).onDestroy(() => {
      stop.abort();
      clearTimeout(this.idleTimer);
      clearTimeout(this.sourceTimer);
    });
    afterNextRender(() => {
      const video = this.media as IosVideo;
      gogWarnIfUnnamed(
        this.root().nativeElement,
        'gog-video-player',
        'Set ariaLabel, such as "A tour of the building".',
      );
      this.canFullscreen.set(!!document.fullscreenEnabled || !!video.webkitEnterFullscreen);
      // A page rendered on the server may have loaded the video, or failed to, before this ran.
      this.checkSource();
      this.readTracks();
      // A `<source>` that fails says so itself, in an event that does not bubble.
      video.addEventListener('error', () => this.checkSource(), {
        capture: true,
        signal: stop.signal,
      });
    });
  }

  /** The `<video>` itself, for what the player has no input for: `player.media.currentTime = 42`. */
  get media(): HTMLVideoElement {
    return this.element().nativeElement;
  }

  /** Starts it. The browser may refuse a start the reader did not ask for; the player then stays paused. */
  play(): void {
    void this.media.play()?.catch(() => this.sync());
  }

  pause(): void {
    this.media.pause();
  }

  protected toggle(): void {
    if (this.media.paused) this.play();
    else this.pause();
  }

  /** Everything the bar shows is read off the element, whichever event says that it changed. */
  protected sync(): void {
    const video = this.media;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    this.state.set({
      paused: video.paused,
      time: video.currentTime || 0,
      duration,
      buffered: video.buffered?.length ? video.buffered.end(video.buffered.length - 1) : 0,
      volume: video.volume,
      muted: video.muted,
      rate: video.playbackRate,
      waiting: !video.paused && !video.ended && video.readyState < HAVE_FUTURE_DATA,
      failed: !!video.error || this.noSource,
    });
    if (!video.paused) this.started.set(true);
  }

  protected onLoadStart(): void {
    this.noSource = false;
    this.sync();
  }

  /**
   * Whether every source has failed. Asked a moment later, because the video also has none for an
   * instant while it chooses one.
   */
  private checkSource(): void {
    this.sync();
    clearTimeout(this.sourceTimer);
    this.sourceTimer = setTimeout(() => {
      this.noSource = this.media.networkState === NETWORK_NO_SOURCE;
      this.sync();
    });
  }

  protected onPlay(): void {
    this.sync();
    this.wake();
    this.gogPlay.emit();
  }

  protected onPause(): void {
    this.sync();
    this.gogPause.emit();
  }

  protected onEnded(): void {
    this.sync();
    this.gogEnded.emit();
  }

  protected readTracks(): void {
    const tracks = this.captions();
    this.tracks.set(tracks.map((track, index) => track.label || track.language || `${index + 1}`));
    this.track.set(tracks.findIndex((track) => track.mode === 'showing'));
  }

  protected selectTrack(event: Event): void {
    const index = Number((event.target as HTMLSelectElement).value);
    this.captions().forEach((track, at) => (track.mode = at === index ? 'showing' : 'disabled'));
    this.track.set(index);
  }

  protected selectRate(event: Event): void {
    this.media.playbackRate = Number((event.target as HTMLSelectElement).value);
  }

  protected seek(event: Event): void {
    this.seekTo(Number((event.target as HTMLInputElement).value));
  }

  protected changeVolume(event: Event): void {
    this.setVolume(Number((event.target as HTMLInputElement).value));
  }

  protected toggleMute(): void {
    const video = this.media;
    // Muted by the slider: give some of the sound back, or the button would seem to do nothing.
    if (!video.muted && video.volume === 0) video.volume = 0.5;
    else video.muted = !video.muted;
    this.sync();
  }

  protected toggleFullscreen(): void {
    const root = this.root().nativeElement;
    if (document.fullscreenElement === root) void document.exitFullscreen();
    else if (root.requestFullscreen) void root.requestFullscreen().catch(() => undefined);
    else (this.media as IosVideo).webkitEnterFullscreen?.();
  }

  protected onFullscreenChange(): void {
    this.fullscreen.set(document.fullscreenElement === this.root().nativeElement);
    this.wake();
  }

  /** The bar is back, and goes again when nothing has moved for a while. */
  protected wake(): void {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.fullscreen()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.wake();
    const target = event.target as HTMLElement;
    if (event.ctrlKey || event.metaKey || event.altKey || target.tagName === 'SELECT') return;
    const onVolume = target.classList.contains('gog-video-player__volume');

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowLeft':
        if (onVolume) return;
        this.seekTo(this.media.currentTime + (event.key === 'ArrowRight' ? 1 : -1) * SEEK_SECONDS);
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        this.setVolume(this.media.volume + (event.key === 'ArrowUp' ? 1 : -1) * VOLUME_STEP);
        break;
      // Space on a button is that button's.
      case ' ':
        if (target.tagName === 'BUTTON') return;
        this.toggle();
        break;
      case 'k':
        this.toggle();
        break;
      case 'm':
        this.toggleMute();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private seekTo(seconds: number): void {
    const { duration } = this.state();
    if (!duration) return;
    this.media.currentTime = Math.min(duration, Math.max(0, seconds));
    this.sync();
  }

  private setVolume(volume: number): void {
    const video = this.media;
    video.volume = Math.min(1, Math.max(0, Math.round(volume * 100) / 100));
    if (video.volume > 0) video.muted = false;
    this.sync();
  }

  private captions(): TextTrack[] {
    return Array.from(this.media.textTracks ?? []).filter((track) =>
      ['captions', 'subtitles'].includes(track.kind),
    );
  }
}

function percent(part: number, whole: number): number {
  return whole > 0 ? Math.min(100, (part / whole) * 100) : 0;
}

/** `1:05`, or `0:01:05` in a video an hour long, so that the width does not change on the way. */
function formatTime(seconds: number, whole: number): string {
  const at = Math.floor(seconds);
  const two = (value: number) => String(value).padStart(2, '0');
  const minutes = Math.floor(at / 60);
  return whole >= 3600
    ? `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(at % 60)}`
    : `${minutes}:${two(at % 60)}`;
}
