import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogVideoPlayerComponent } from './video-player.component';

@Component({
  imports: [GogVideoPlayerComponent],
  template: `
    <gog-video-player
      ariaLabel="A tour"
      src="tour.mp4"
      [playbackRates]="rates"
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
  const host = fixture.componentInstance;
  return { fixture, host, root, video, state, named, player, key, press };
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

  it('offers captions and subtitles, and none of the other tracks', () => {
    const { video, named } = setup();
    const select = named<HTMLSelectElement>('Captions');
    expect(Array.from(select.options, (option) => option.text.trim())).toEqual([
      'Captions: Off',
      'English',
      'de',
    ]);
    const modes = () => Array.from(video.textTracks, (track) => track.mode);
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    expect(modes()).toEqual(['disabled', 'showing', 'disabled']);
    select.value = '-1';
    select.dispatchEvent(new Event('change'));
    expect(modes()).toEqual(['disabled', 'disabled', 'disabled']);
  });

  it('changes the speed, and hides the choice without one', () => {
    const { video, named } = setup();
    const select = named<HTMLSelectElement>('Playback speed');
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    expect(video.playbackRate).toBe(2);
    expect(setup((host) => (host.rates = [])).named('Playback speed')).toBeNull();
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
