import { afterEach, describe, expect, it, vi } from "vitest";
import { claimPlaybackSession, isIOS, releasePlaybackSession } from "./music";

const nav = (p: Partial<Navigator> & { audioSession?: { type: string } }) => p as Navigator & { audioSession?: { type: string } };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile";

describe("modo silencio del iPhone", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("detecta iPhone e iPad (también el iPad que se presenta como Mac)", () => {
    expect(isIOS(nav({ userAgent: IPHONE, platform: "iPhone", maxTouchPoints: 5 }))).toBe(true);
    expect(isIOS(nav({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 5 }))).toBe(true);
    expect(isIOS(nav({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 0 }))).toBe(false);
    expect(isIOS(nav({ userAgent: ANDROID, platform: "Linux armv8l", maxTouchPoints: 5 }))).toBe(false);
  });

  it("iOS 17+: pide la sesión de reproducción y la suelta al cerrar", () => {
    const n = nav({ userAgent: IPHONE, platform: "iPhone", maxTouchPoints: 5, audioSession: { type: "auto" } });
    claimPlaybackSession(n);
    expect(n.audioSession!.type).toBe("playback");
    releasePlaybackSession(n);
    expect(n.audioSession!.type).toBe("auto");
  });

  it("iOS viejo: reproduce un audio mudo en loop", () => {
    const play = vi.fn(() => Promise.resolve());
    const pause = vi.fn();
    const created: { loop: boolean; src: string }[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        loop = false;
        constructor(public src: string) {
          created.push(this);
        }
        setAttribute() {}
        play = play;
        pause = pause;
      },
    );
    vi.stubGlobal("URL", { ...URL, createObjectURL: () => "blob:silencio" });
    const n = nav({ userAgent: IPHONE, platform: "iPhone", maxTouchPoints: 5 });
    claimPlaybackSession(n);
    expect(created).toHaveLength(1);
    expect(created[0].loop).toBe(true);
    expect(play).toHaveBeenCalled();
    releasePlaybackSession(n);
    expect(pause).toHaveBeenCalled();
  });

  it("Android y escritorio: no toca nada", () => {
    const AudioSpy = vi.fn();
    vi.stubGlobal("Audio", AudioSpy);
    claimPlaybackSession(nav({ userAgent: ANDROID, platform: "Linux armv8l", maxTouchPoints: 5 }));
    expect(AudioSpy).not.toHaveBeenCalled();
  });
});
