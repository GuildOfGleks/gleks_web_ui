import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogVideoPlayerComponent, type GogVideoQuality } from './video-player.component';

@Component({
  imports: [GogVideoPlayerComponent],
  template: `
    <gog-video-player
      ariaLabel="A tour"
      src="tour.mp4"
      [playbackRates]="rates"
      [qualities]="qualities"
      [(quality)]="quality"
      crossorigin="anonymous"
      loop
      (gogPlay)="log.push('play')"
      (gogPause)="log.push('pause')"
      (gogEnded)="log.push('ended')"
    >
      <track kind="captions" src="en.vtt" label="English" />
    </gog-video-player>
  `,
})
class Host {
  rates: readonly number[] = [1, 2];
  qualities: readonly GogVideoQuality[] = [];
  quality: string | undefined;
  readonly log: string[] = [];
}

/** jsdom's `<video>` plays nothing: this one keeps the state a real one would. */
function fake(video: HTMLVideoElement, over: Record<string, unknown> = {}) {
  const state: Record<string, unknown> = {
    paused: true,
    ended: false,
    currentTime: 0,
    duration: 200,
    readyState: 4,
    networkState: 1,
    error: null,
    buffered: { length: 1, end: () => 100 },
    textTracks: [
      { kind: 'captions', label: 'English', language: 'en', mode: 'disabled' },
      { kind: 'subtitles', label: '', language: 'de', mode: 'disabled' },
      { kind: 'chapters', label: 'Chapters', language: 'en', mode: 'disabled' },
    ],
    ...over,
  };
  for (const key of Object.keys(state)) {
    Object.defineProperty(video, key, {
      configurable: true,
      get: () => state[key],
      set: (value) => (state[key] = value),
    });
  }
  video.play = () => {
    state['paused'] = false;
    video.dispatchEvent(new Event('play'));
    return Promise.resolve();
  };
  video.pause = () => {
    state['paused'] = true;
    video.dispatchEvent(new Event('pause'));
  };
  video.dispatchEvent(new Event('loadedmetadata'));
  return state;
}

function setup(change: (host: Host) => void = () => undefined, over?: Record<string, unknown>) {
  const fixture = TestBed.createComponent(Host);
  change(fixture.componentInstance);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const video = root.querySelector('video')!;
  const state = fake(video, over);
  fixture.detectChanges();
  const named = <T extends HTMLElement = HTMLButtonElement>(label: string) =>
    root.querySelector<T>(`.gog-video-player[aria-label="${label}"], [aria-label="${label}"]`)!;
  const player = root.querySelector<HTMLElement>('.gog-video-player')!;
  const key = (name: string, target: HTMLElement = player) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const press = (label: string) => {
    named(label).click();
    fixture.detectChanges();
  };
  const rows = () => Array.from(root.querySelectorAll<HTMLElement>('[role="menu"] button'));
  const textOf = (row: HTMLElement) => row.textContent!.replace(/\s+/g, ' ').trim();
  const items = () => rows().map(textOf);
  const pick = (text: string) => {
    rows()
      .find((row) => textOf(row) === text)!
      .click();
    fixture.detectChanges();
  };
  const host = fixture.componentInstance;
  return { fixture, host, root, video, state, named, player, key, press, items, pick };
}

/** A finger on the picture, `share` of the way across it. */
function tap(video: HTMLVideoElement, share: number) {
  video.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
  const down = new Event('pointerdown', { bubbles: true });
  Object.defineProperty(down, 'pointerType', { value: 'touch' });
  video.dispatchEvent(down);
  video.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: share * 100 }));
}

describe('GogVideoPlayerComponent', () => {
  it('forwards the native attributes and the tracks', () => {
    const { video, player } = setup();
    expect(video.getAttribute('src')).toBe('tour.mp4');
    expect(video.getAttribute('crossorigin')).toBe('anonymous');
    expect(video.getAttribute('preload')).toBe('metadata');
    expect(video.hasAttribute('controls')).toBe(false);
    expect(video.loop).toBe(true);
    expect(video.querySelector('track')?.getAttribute('label')).toBe('English');
    expect(player.getAttribute('role')).toBe('group');
    expect(player.getAttribute('aria-label')).toBe('A tour');
  });

  it('plays and pauses by the button and by a press on the picture', () => {
    const { fixture, host, root, video, press, named } = setup();
    expect(root.querySelector('.gog-video-player__start')).not.toBeNull();
    press('Play');
    expect(named('Pause')).not.toBeNull();
    expect(root.querySelector('.gog-video-player__start')).toBeNull();
    video.click();
    fixture.detectChanges();
    expect(named('Play')).not.toBeNull();
    video.dispatchEvent(new Event('ended'));
    expect(host.log).toEqual(['play', 'pause', 'ended']);
  });

  it('is the full screen on a double click, but not for a finger', () => {
    const { video, player } = setup();
    player.requestFullscreen = vi.fn(() => Promise.resolve());
    video.dispatchEvent(new Event('dblclick'));
    expect(player.requestFullscreen).toHaveBeenCalledTimes(1);
    tap(video, 0.5);
    video.dispatchEvent(new Event('dblclick'));
    expect(player.requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('answers a finger with the bar first, and moves by two taps at a side', () => {
    const { fixture, root, video, state, player, press } = setup();
    const hidden = () => {
      fixture.detectChanges();
      return player.classList.contains('gog-video-player--idle');
    };
    tap(video, 0.5);
    expect(state['paused']).toBe(false);
    tap(video, 0.5);
    expect([state['paused'], hidden()]).toEqual([false, true]);
    tap(video, 0.5);
    expect(hidden()).toBe(false);
    tap(video, 0.9);
    tap(video, 0.9);
    tap(video, 0.9);
    fixture.detectChanges();
    expect(state['currentTime']).toBe(20);
    expect(root.querySelector('.gog-video-player__flash--right')?.textContent?.trim()).toBe('+20');
    press('Pause');
    tap(video, 0.1);
    expect([state['paused'], state['currentTime']]).toEqual([true, 20]);
    tap(video, 0.1);
    expect([state['paused'], state['currentTime']]).toEqual([true, 10]);
  });

  it('stays paused when the browser refuses to start', async () => {
    const { fixture, video, press, named } = setup();
    video.play = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
    press('Play');
    await fixture.whenStable();
    expect(named('Play')).not.toBeNull();
  });

  it('shows the time, and seeks by the line and the arrow keys', () => {
    const { fixture, root, state, named, key } = setup();
    const seek = named<HTMLInputElement>('Seek');
    expect(root.querySelector('.gog-video-player__time')?.textContent?.trim()).toBe('0:00 / 3:20');
    seek.value = '65';
    seek.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(state['currentTime']).toBe(65);
    expect(seek.getAttribute('aria-valuetext')).toBe('1:05 of 3:20');
    key('ArrowRight', seek);
    expect(state['currentTime']).toBe(70);
    state['currentTime'] = 2;
    key('ArrowLeft');
    expect(state['currentTime']).toBe(0);
  });

  it('writes the hours of a long video from the start', () => {
    const { root } = setup(undefined, { duration: 3725, currentTime: 61 });
    expect(root.querySelector('.gog-video-player__time')?.textContent?.trim()).toBe(
      '0:01:01 / 1:02:05',
    );
  });

  it('takes the other keys of a player, in a layout without Latin letters too', () => {
    const { state, player, key } = setup();
    key('l');
    expect(state['currentTime']).toBe(10);
    key('J');
    expect(state['currentTime']).toBe(0);
    key('5');
    expect(state['currentTime']).toBe(100);
    key('End');
    expect(state['currentTime']).toBe(200);
    key('Home');
    expect(state['currentTime']).toBe(0);
    player.dispatchEvent(new KeyboardEvent('keydown', { key: '\u043b', code: 'KeyK' }));
    expect(state['paused']).toBe(false);
  });

  it('shows the time under the pointer on the line', () => {
    const { fixture, root, named } = setup();
    const seek = named('Seek');
    seek.getBoundingClientRect = () => new DOMRect(0, 0, 400, 24);
    seek.dispatchEvent(new MouseEvent('pointermove', { clientX: 100 }));
    fixture.detectChanges();
    expect(root.querySelector('.gog-video-player__tip')?.textContent?.trim()).toBe('0:50');
    seek.dispatchEvent(new Event('pointerleave'));
    fixture.detectChanges();
    expect(root.querySelector('.gog-video-player__tip')).toBeNull();
  });

  it('lifts the captions over the bar, except those with a place of their own', () => {
    const cues = [
      { text: 'One\ntwo', line: 'auto' },
      { text: 'Placed', line: 10 },
    ];
    const track = { kind: 'captions', label: 'English', mode: 'showing', activeCues: cues };
    const { fixture, root, video, player, press } = setup(undefined, {
      textTracks: [track],
      clientHeight: 500,
    });
    const bar = root.querySelector('.gog-video-player__bar')!;
    Object.defineProperty(bar, 'offsetHeight', { value: 90 });
    press('Play');
    press('Captions');
    press('Captions');
    expect(cues.map((cue) => cue.line)).toEqual([-5, 10]);
    const leave = new MouseEvent('pointerleave');
    Object.defineProperty(leave, 'pointerType', { value: 'mouse' });
    player.dispatchEvent(leave);
    fixture.detectChanges();
    expect(cues.map((cue) => cue.line)).toEqual(['auto', 10]);
    expect(video.paused).toBe(false);
  });

  it('cannot seek where there is no length, as in a live stream', () => {
    const { state, named, key } = setup(undefined, { duration: Infinity });
    expect(named<HTMLInputElement>('Seek').disabled).toBe(true);
    key('ArrowRight');
    expect(state['currentTime']).toBe(0);
  });

  it('changes the volume and mutes', () => {
    const { fixture, video, named, key, press } = setup();
    key('ArrowDown');
    expect(video.volume).toBe(0.9);
    press('Mute');
    expect(video.muted).toBe(true);
    const slider = named<HTMLInputElement>('Volume');
    expect(slider.value).toBe('0');
    slider.value = '0.4';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(video.muted).toBe(false);
    expect(slider.getAttribute('aria-valuetext')).toBe('40%');
    slider.value = '0';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    press('Unmute');
    expect(video.volume).toBe(0.5);
    // The volume slider keeps its own left and right.
    expect(key('ArrowLeft', slider).defaultPrevented).toBe(false);
  });

  it('turns the captions on and off, and back to the language picked', () => {
    const { video, named, press, key, items, pick } = setup();
    const modes = () => Array.from(video.textTracks, (track) => track.mode);
    expect(named('Captions').getAttribute('aria-pressed')).toBe('false');
    press('Captions');
    expect(modes()).toEqual(['showing', 'disabled', 'disabled']);
    expect(named('Captions').getAttribute('aria-pressed')).toBe('true');

    press('Settings');
    expect(items()).toEqual(['Captions English', 'Playback speed 1×']);
    pick('Captions English');
    expect(items()).toEqual(['Captions', 'Off', 'English', 'de']);
    pick('de');
    expect(modes()).toEqual(['disabled', 'showing', 'disabled']);
    expect(items()[0]).toBe('Captions de');
    key('c');
    expect(modes()).toEqual(['disabled', 'disabled', 'disabled']);
    key('c');
    expect(modes()).toEqual(['disabled', 'showing', 'disabled']);
  });

  it('changes the speed, and has no settings with nothing to set', () => {
    const { video, press, pick } = setup();
    press('Settings');
    pick('Playback speed 1×');
    pick('2×');
    expect([video.playbackRate, video.defaultPlaybackRate]).toEqual([2, 2]);
    const bare = setup((host) => (host.rates = []), { textTracks: [] });
    expect(bare.named('Settings')).toBeNull();
    expect(bare.named('Captions')).toBeNull();
  });

  it('works the settings from the keyboard', () => {
    const { fixture, root, named, press, key, items } = setup();
    document.body.append(root);
    const focused = () => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim();
    const send = (name: string) => key(name, document.activeElement as HTMLElement);
    press('Settings');
    expect(focused()).toBe('Captions Off');
    send('ArrowDown');
    expect(focused()).toBe('Playback speed 1×');
    send('ArrowRight');
    expect(items()).toEqual(['Playback speed', '1×', '2×']);
    expect(focused()).toBe('1×');
    send('Escape');
    expect(focused()).toBe('Playback speed 1×');
    send('Escape');
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(named('Settings'));

    press('Settings');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('[role="menu"]')).toBeNull();
    root.remove();
  });

  it('goes on from the same second in another quality', () => {
    const { fixture, host, root, video, state, press, pick } = setup((host) => {
      host.qualities = [
        { label: '1080p', src: 'high.mp4' },
        { label: '480p', src: 'low.mp4' },
      ];
    });
    expect(video.getAttribute('src')).toBe('high.mp4');
    press('Play');
    state['currentTime'] = 65;
    video.dispatchEvent(new Event('timeupdate'));
    press('Settings');
    pick('Quality 1080p');
    pick('480p');
    expect(video.getAttribute('src')).toBe('low.mp4');
    expect(host.quality).toBe('480p');

    // What a browser does to the element when its source changes.
    Object.assign(state, { paused: true, currentTime: 0 });
    video.dispatchEvent(new Event('loadstart'));
    fixture.detectChanges();
    expect(root.querySelector('.gog-video-player__time')?.textContent).toContain('1:05');
    video.dispatchEvent(new Event('loadedmetadata'));
    fixture.detectChanges();
    expect([state['currentTime'], state['paused']]).toEqual([65, false]);
    expect(host.log).toEqual(['play']);
  });

  it('leaves Space to a focused button, and letters with a modifier to the browser', () => {
    const { state, named, player, key } = setup();
    expect(key(' ', named('Mute')).defaultPrevented).toBe(false);
    expect(state['paused']).toBe(true);
    key('k');
    expect(state['paused']).toBe(false);
    key('m');
    expect(named('Unmute')).not.toBeNull();
    const event = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, cancelable: true });
    player.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('says that it waits, and that no source can be played', async () => {
    const { fixture, root, video, state } = setup();
    state['paused'] = false;
    state['readyState'] = 2;
    video.dispatchEvent(new Event('waiting'));
    fixture.detectChanges();
    expect(root.querySelector('[aria-busy="true"] gog-spinner')).not.toBeNull();
    state['networkState'] = 3;
    video.querySelector('track')!.dispatchEvent(new Event('error'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.querySelector('[role="alert"]')?.textContent).toBe('The video cannot be played.');
    });
    state['networkState'] = 2;
    video.dispatchEvent(new Event('loadstart'));
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')).toBeNull();
  });

  describe('on the full screen', () => {
    let current: Element | null = null;

    beforeEach(() => {
      vi.useFakeTimers();
      current = null;
      Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        get: () => current,
      });
    });
    afterEach(() => {
      vi.useRealTimers();
      Reflect.deleteProperty(document, 'fullscreenEnabled');
      Reflect.deleteProperty(document, 'fullscreenElement');
    });

    it('is all of the player, and the bar of a playing video goes away until something moves', () => {
      const { fixture, named, player, press } = setup();
      player.requestFullscreen = () => {
        current = player;
        player.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
        return Promise.resolve();
      };
      const idleAfter = (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
        return player.classList.contains('gog-video-player--idle');
      };
      press('Full screen');
      expect(named('Exit full screen')).not.toBeNull();
      expect(idleAfter(4000)).toBe(false);
      press('Play');
      expect(idleAfter(4000)).toBe(true);
      player.dispatchEvent(new Event('pointermove'));
      expect(idleAfter(0)).toBe(false);
    });
  });
});
