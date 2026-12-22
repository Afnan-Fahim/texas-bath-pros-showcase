// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroVideo } from '@/components/HeroVideo';

let paused = true;
let play: ReturnType<typeof vi.fn<() => Promise<void>>>;

describe('The homepage video plays with sound, replays once muted, and can be controlled', () => {
  beforeEach(() => {
    paused = true;
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      disconnect() {}
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get: () => paused });
    play = vi.fn(function(this: HTMLMediaElement) {
      paused = false;
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function(this: HTMLMediaElement) {
      paused = true;
      this.dispatchEvent(new Event('pause'));
    });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('A visitor sees a Play button when the browser has not started the video', () => {
    render(<HeroVideo />);
    expect(screen.getByRole('button', { name: 'Play video' })).toBeTruthy();
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Texas Bath Solutions shower remodel walkthrough video').getAttribute('preload')).toBe('none');
  });

  it('A visitor can start with sound, pause, and resume the video', async () => {
    render(<HeroVideo />);
    const video = screen.getByLabelText('Texas Bath Solutions shower remodel walkthrough video') as HTMLVideoElement;
    fireEvent.click(screen.getByRole('button', { name: 'Play video' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause video' })).toBeTruthy());
    expect(video.muted).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Pause video' }));
    expect(screen.getByRole('button', { name: 'Play video' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play video' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause video' })).toBeTruthy());
  });

  it('A visitor gets exactly one muted replay before the video stops', async () => {
    render(<HeroVideo />);
    const video = screen.getByLabelText('Texas Bath Solutions shower remodel walkthrough video') as HTMLVideoElement;
    fireEvent.click(screen.getByRole('button', { name: 'Play video' }));
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    fireEvent.ended(video);
    expect(video.muted).toBe(true);
    expect(play).toHaveBeenCalledTimes(2);
    fireEvent.ended(video);
    expect(play).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Play video again' })).toBeTruthy();
  });
});
