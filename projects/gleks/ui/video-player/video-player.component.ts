import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import {
  GOG_CONFIG,
  gogWarnIfUnnamed,
  isRovingFocusKey,
  nextRovingFocusIndex,
} from '@guildofgleks/ui/shared';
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
  videoSettings: 'Settings',
  videoQuality: 'Quality',
  videoSpeed: 'Playback speed',
  videoFullscreen: 'Full screen',
  videoExitFullscreen: 'Exit full screen',
  videoError: 'The video cannot be played.',
};

const SEEK_SECONDS = 5;
/** Further: J and L, and two taps at a side. */
const JUMP_SECONDS = 10;
const VOLUME_STEP = 0.1;
/** Two taps closer than this are one gesture. */
const DOUBLE_TAP_MS = 300;
/** How long what a key or a press has done stays over the picture. */
const FLASH_MS = 700;
/** A caption's line, as a share of the picture's height: what browsers draw. */
const CAPTION_LINE = 0.06;
/** How long a still pointer leaves the controls over a playing video. */
const IDLE_MS = 3000;
/** `HTMLMediaElement`'s constants, which the server does not have. */
const HAVE_FUTURE_DATA = 3;
const NETWORK_NO_SOURCE = 3;

/** The iPhone puts only the video itself on the full screen, under its own name. */
type IosVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/** One of the copies `gog-video-player` can play. */
export interface GogVideoQuality {
  /** What the reader picks, e.g. `'720p'`. Unique in its list. */
  label: string;
  /**
   * The copy's file. Leave it out where a streaming library switches by itself, and tell it from
   * `(qualityChange)`.
   */
  src?: string;
}

/** What a key or a press has just done, shown over the picture for a moment. */
interface Flash {
  readonly id: number;
  readonly side: 'left' | 'center' | 'right';
  readonly icon?: 'play' | 'pause' | 'volume' | 'volume-off';
  readonly text?: string;
  readonly seconds?: number;
}

/** A page of the settings menu. */
type Section = 'quality' | 'captions' | 'speed';

interface Choice {
  readonly label: string;
  readonly selected: boolean;
  readonly pick: () => void;
}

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
 * The bar lies over the picture and goes away while the video plays and the pointer is still. A press
 * on the picture plays and pauses, a double one is the full screen; two taps of a finger at a side
 * move ten seconds.
 */
@Component({
  selector: 'gog-video-player',
  imports: [GogIconComponent, GogScrollComponent, GogSpinnerComponent],
  templateUrl: './video-player.component.html',
  styleUrl: './video-player.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogVideoPlayerComponent {
  /** The file. With several formats put `<source>` elements inside instead. */
  readonly src = input<string | undefined>(undefined);
  /** Copies of the video to choose from, the one to start with first. They take the place of `src`. */
  readonly qualities = input<readonly GogVideoQuality[]>([]);
  /** The `label` of the copy that plays. Unset, the first one. */
  readonly quality = model<string | undefined>(undefined);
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
  private flashTimer: ReturnType<typeof setTimeout> | undefined;
  /** At most one; a list, so that the next one is a new element and plays its animation again. */
  protected readonly flashes = signal<readonly Flash[]>([]);
  /** The time under the pointer on the line, and how far along it that is. */
  protected readonly pointed = signal<{ time: string; share: number } | null>(null);
  /** How the last press on the picture began: a finger first brings the bar back. */
  private pressed = { touch: false, barHidden: false };
  private lastTap = { at: 0, side: 0 };
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  /** Captions that the player places itself, and so may move. */
  private readonly placedCues = new WeakSet<TextTrackCue>();
  private readonly stop = new AbortController();
  private noSource = false;

  protected readonly currentQuality = computed(
    () =>
      this.qualities().find((quality) => quality.label === this.quality()) ?? this.qualities()[0],
  );
  protected readonly source = computed(() => this.currentQuality()?.src ?? this.src());
  /** Where to go on from, while another copy of the same video loads. */
  private resume: { time: number; playing: boolean } | null = null;
  private resuming = false;

  private readonly settingsButton = viewChild<ElementRef<HTMLElement>>('settingsButton');
  private readonly menuPanel = viewChild<ElementRef<HTMLElement>>('menuPanel');
  /** The settings menu: closed, its first page, or the choices of one setting. */
  protected readonly menu = signal<'closed' | 'main' | Section>('closed');
  /** The setting the reader has just come back from, which takes the focus again. */
  private lastSection: Section | null = null;
  /** What the captions button turns on again. */
  private lastTrack = 0;

  protected readonly sections = computed(() => {
    const sections: { id: Section; label: string; value: string }[] = [];
    if (this.qualities().length > 1) {
      const value = this.currentQuality()?.label ?? '';
      sections.push({ id: 'quality', label: this.labels.videoQuality, value });
    }
    if (this.tracks().length) {
      const value = this.tracks()[this.track()] ?? this.labels.videoCaptionsOff;
      sections.push({ id: 'captions', label: this.labels.videoCaptions, value });
    }
    if (this.playbackRates().length > 1) {
      sections.push({ id: 'speed', label: this.labels.videoSpeed, value: `${this.state().rate}×` });
    }
    return sections;
  });
  protected readonly section = computed(() =>
    this.sections().find((section) => section.id === this.menu()),
  );
  protected readonly choices = computed<readonly Choice[]>(() => {
    switch (this.menu()) {
      case 'quality':
        return this.qualities().map((quality) => ({
          label: quality.label,
          selected: quality === this.currentQuality(),
          pick: () => this.quality.set(quality.label),
        }));
      case 'captions':
        return [this.labels.videoCaptionsOff, ...this.tracks()].map((label, index) => ({
          label,
          selected: this.track() === index - 1,
          pick: () => this.showTrack(index - 1),
        }));
      case 'speed':
        return this.playbackRates().map((rate) => ({
          label: `${rate}×`,
          selected: rate === this.state().rate,
          pick: () => this.setRate(rate),
        }));
      default:
        return [];
    }
  });

  protected readonly silent = computed(() => this.state().muted || this.state().volume === 0);
  protected readonly hideBar = computed(
    () => this.idle() && !this.state().paused && this.menu() === 'closed',
  );
  protected readonly played = computed(() => percent(this.state().time, this.state().duration));
  protected readonly loaded = computed(() => percent(this.state().buffered, this.state().duration));
  protected readonly clock = computed(() => {
    const { time, duration } = this.state();
    return { time: formatTime(time, duration), duration: formatTime(duration, duration) };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stop.abort();
      clearTimeout(this.idleTimer);
      clearTimeout(this.flashTimer);
      clearTimeout(this.sourceTimer);
    });

    // Another copy of the same video goes on from the same second. Runs before the new `src` is
    // written, while the element still knows where it was.
    let last: { src: unknown; list: unknown; source: unknown } | null = null;
    effect(() => {
      const next = { src: this.src(), list: this.qualities(), source: this.source() };
      const same = last?.src === next.src && last?.list === next.list;
      if (last && same && last.source !== next.source) untracked(() => this.keepPlace());
      last = next;
    });

    afterRenderEffect(() => {
      const menu = this.menu();
      const panel = this.menuPanel()?.nativeElement;
      if (menu === 'closed' || !panel) return;
      const target =
        menu === 'main'
          ? panel.querySelector<HTMLElement>(`[data-section="${this.lastSection}"]`)
          : panel.querySelector<HTMLElement>('[aria-checked="true"]');
      (target ?? panel.querySelector('button'))?.focus({ preventScroll: menu === 'main' });
    });
    afterRenderEffect(() => {
      this.hideBar();
      this.track();
      this.fullscreen();
      this.placeCaptions();
    });
    // A press anywhere else closes the menu.
    effect((onCleanup) => {
      if (this.menu() === 'closed') return;
      const outside = (event: Event) => {
        const path = event.composedPath();
        const inside = [this.menuPanel(), this.settingsButton()].some(
          (part) => part && path.includes(part.nativeElement),
        );
        if (!inside) this.menu.set('closed');
      };
      document.addEventListener('pointerdown', outside);
      onCleanup(() => document.removeEventListener('pointerdown', outside));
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
        signal: this.stop.signal,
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

  protected onPictureDown(event: PointerEvent): void {
    this.pressed = { touch: event.pointerType === 'touch', barHidden: this.hideBar() };
  }

  protected onPictureClick(event: MouseEvent): void {
    if (!this.pressed.touch) {
      this.toggle();
      this.flash({ side: 'center', icon: this.media.paused ? 'pause' : 'play' });
      return;
    }
    const box = this.media.getBoundingClientRect();
    const share = (event.clientX - box.left) / (box.width || 1);
    const side = share < 1 / 3 ? -1 : share > 2 / 3 ? 1 : 0;
    const again = side && this.lastTap.side === side;
    if (again && event.timeStamp - this.lastTap.at < DOUBLE_TAP_MS) {
      this.lastTap.at = event.timeStamp;
      this.jump(side * JUMP_SECONDS);
      return;
    }
    this.lastTap = { at: event.timeStamp, side };
    // The first tap of two must not start or stop anything, so at the sides a single one does not.
    if (!this.started() || (this.media.paused && !side)) this.play();
    else if (!this.media.paused && !this.pressed.barHidden) this.idle.set(true);
  }

  protected onPictureDoubleClick(): void {
    if (!this.pressed.touch) this.toggleFullscreen();
  }

  /** Seeks by a key or a tap, and says by how much; quick repeats add up. */
  private jump(by: number): void {
    if (!this.state().duration) return;
    this.seekTo(this.media.currentTime + by);
    const side = by < 0 ? 'left' : 'right';
    const last = this.flashes()[0];
    const seconds = by + (last?.side === side ? (last.seconds ?? 0) : 0);
    this.flash({ side, seconds, text: `${by < 0 ? '−' : '+'}${Math.abs(seconds)}` });
  }

  private flash(flash: Omit<Flash, 'id'>): void {
    clearTimeout(this.flashTimer);
    this.flashes.update(([last]) => [{ ...flash, id: (last?.id ?? 0) + 1 }]);
    this.flashTimer = setTimeout(() => this.flashes.set([]), FLASH_MS);
  }

  private flashVolume(): void {
    const { volume } = this.media;
    if (this.silent()) this.flash({ side: 'center', icon: 'volume-off' });
    else this.flash({ side: 'center', icon: 'volume', text: `${Math.round(volume * 100)}%` });
  }

  /** The time under the pointer. The thumb stops half its width short of each end of the line. */
  protected point(event: PointerEvent): void {
    const { duration } = this.state();
    const line = event.target as HTMLElement;
    const box = line.getBoundingClientRect();
    if (!duration || !box.width) return;
    const half = parseFloat(getComputedStyle(line).getPropertyValue('--thumb')) / 2 || 0;
    const along = (event.clientX - box.left - half) / (box.width - 2 * half);
    const share = Math.min(1, Math.max(0, along));
    this.pointed.set({ time: formatTime(share * duration, duration), share });
  }

  /** Lifts the captions over the bar, and lets them down again when it goes. */
  private readonly placeCaptions = (): void => {
    const height = this.media.clientHeight;
    const bar = this.bar().nativeElement;
    // From the line down: the shade above it hides nothing.
    const covered = bar.offsetHeight - (bar.querySelector<HTMLElement>('div')?.offsetTop ?? 0);
    const lines =
      height && !untracked(this.hideBar) ? Math.ceil(covered / (height * CAPTION_LINE)) : 0;
    for (const track of this.captions()) {
      let moved = false;
      for (const each of Array.from(track.activeCues ?? [])) {
        const cue = each as VTTCue;
        // One with a place of its own was put there by whoever wrote the captions.
        if (cue.line !== 'auto' && !this.placedCues.has(cue)) continue;
        const line = lines ? -(lines + cue.text.split('\n').length) : 'auto';
        if (cue.line === line) continue;
        this.placedCues.add(cue);
        cue.line = line;
        moved = true;
      }
      // Chrome does not draw a caption again for a new `line` alone.
      if (moved && track.mode === 'showing') {
        track.mode = 'hidden';
        track.mode = 'showing';
      }
    }
  };

  /** Everything the bar shows is read off the element, whichever event says that it changed. */
  protected sync(): void {
    const video = this.media;
    const { resume } = this;
    // Between two copies the bar stays as it was, instead of jumping to the start and back.
    if (resume) {
      this.state.update((state) => ({
        ...state,
        paused: !resume.playing,
        time: resume.time,
        waiting: resume.playing,
      }));
      return;
    }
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
      if (this.noSource || this.media.error) this.resume = null;
      this.sync();
    });
  }

  protected onPlay(): void {
    this.sync();
    this.wake();
    if (this.resuming) this.resuming = false;
    else this.gogPlay.emit();
  }

  protected onPause(): void {
    this.sync();
    this.gogPause.emit();
  }

  protected onEnded(): void {
    this.sync();
    this.gogEnded.emit();
  }

  protected onMetadata(): void {
    const { resume } = this;
    this.resume = null;
    if (resume) {
      this.media.currentTime = resume.time;
      if (resume.playing) {
        this.resuming = true;
        this.play();
      } else {
        // Or `autoplay` would start a video the reader has paused.
        this.media.pause();
      }
    }
    this.sync();
    this.readTracks();
  }

  private keepPlace(): void {
    const video = this.media;
    this.resume ??= { time: video.currentTime || 0, playing: !video.paused };
  }

  protected readTracks(): void {
    const tracks = this.captions();
    for (const track of tracks) {
      track.addEventListener?.('cuechange', this.placeCaptions, { signal: this.stop.signal });
    }
    this.tracks.set(tracks.map((track, index) => track.label || track.language || `${index + 1}`));
    this.track.set(tracks.findIndex((track) => track.mode === 'showing'));
    if (this.track() >= 0) this.lastTrack = this.track();
  }

  private showTrack(index: number): void {
    this.captions().forEach((track, at) => (track.mode = at === index ? 'showing' : 'disabled'));
    this.track.set(index);
    if (index >= 0) this.lastTrack = index;
  }

  protected toggleCaptions(): void {
    if (this.tracks().length) this.showTrack(this.track() === -1 ? this.lastTrack : -1);
  }

  private setRate(rate: number): void {
    // The default too, which is what a newly loaded copy starts with.
    this.media.defaultPlaybackRate = rate;
    this.media.playbackRate = rate;
    this.sync();
  }

  protected toggleMenu(): void {
    this.lastSection = null;
    this.menu.update((menu) => (menu === 'closed' ? 'main' : 'closed'));
  }

  protected openSection(section: Section): void {
    this.lastSection = section;
    this.menu.set(section);
  }

  protected choose(choice: Choice): void {
    choice.pick();
    this.menu.set('main');
  }

  private closeMenu(): void {
    this.menu.set('closed');
    this.settingsButton()?.nativeElement.focus();
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    this.wake();
    const items = Array.from(this.menuPanel()!.nativeElement.querySelectorAll('button'));
    const at = items.indexOf(event.target as HTMLButtonElement);
    if (isRovingFocusKey(event.key)) {
      items[nextRovingFocusIndex(event.key, at, items.length)]?.focus();
    } else if (event.key === 'Escape' || event.key === 'ArrowLeft') {
      if (this.menu() !== 'main') this.menu.set('main');
      else if (event.key === 'Escape') this.closeMenu();
    } else if (event.key === 'ArrowRight') {
      if (this.menu() === 'main') items[at]?.click();
    } else if (event.key === 'Tab') {
      // The focus goes on from the button, in the browser's own way.
      this.closeMenu();
      event.stopPropagation();
      return;
    } else {
      // Enter and Space are the item's; nothing here is a key of the player.
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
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
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  protected onLeave(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.idle.set(true);
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.wake();
    const target = event.target as HTMLElement;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const onVolume = target.classList.contains('gog-video-player__volume');

    const key = latinKey(event);
    if (/^\d$/.test(key)) {
      this.seekTo((Number(key) / 10) * this.state().duration);
      event.preventDefault();
      return;
    }
    switch (key) {
      case 'ArrowRight':
      case 'ArrowLeft':
        if (onVolume) return;
        this.jump(key === 'ArrowRight' ? SEEK_SECONDS : -SEEK_SECONDS);
        break;
      case 'l':
      case 'j':
        this.jump(key === 'l' ? JUMP_SECONDS : -JUMP_SECONDS);
        break;
      case 'Home':
      case 'End':
        if (onVolume) return;
        this.seekTo(key === 'Home' ? 0 : this.state().duration);
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        this.setVolume(this.media.volume + (key === 'ArrowUp' ? 1 : -1) * VOLUME_STEP);
        this.flashVolume();
        break;
      // Space on a button is that button's.
      case ' ':
        if (target.tagName === 'BUTTON') return;
        this.toggle();
        this.flash({ side: 'center', icon: this.media.paused ? 'pause' : 'play' });
        break;
      case 'k':
        this.toggle();
        this.flash({ side: 'center', icon: this.media.paused ? 'pause' : 'play' });
        break;
      case 'm':
        this.toggleMute();
        this.flashVolume();
        break;
      case 'c':
        this.toggleCaptions();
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

/** The letter on the key where the layout has no Latin ones, or the shortcuts would be gone there. */
function latinKey(event: KeyboardEvent): string {
  if (event.key.length > 1 || event.key.charCodeAt(0) < 128) {
    return event.key.length > 1 ? event.key : event.key.toLowerCase();
  }
  return /^Key([A-Z])$/.exec(event.code)?.[1].toLowerCase() ?? event.key;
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
