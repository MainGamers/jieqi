import { context as hostContext } from "#imports";
import { onBeforeUnmount, onMounted, ref } from "vue";
import { JIEQI_SOUND_NAMES, type JieqiSoundName } from "~/utils/jieqi-assets";

const STORAGE_KEY = "mgs-play-jieqi-sound";
/** 首次手势前解码未完成时，最多补播这么久之内的请求，避免迟到的声音 */
const LATE_PLAY_WINDOW_MS = 250;

interface PlayOptions {
  /** 秒 */
  delay?: number;
  volume?: number;
  /** 随机变调幅度（playbackRate ±），让连续落子不机械 */
  variation?: number;
}

interface UseJieqiSoundOptions {
  /** 只预取这些音效；默认揭棋全套 */
  names?: readonly JieqiSoundName[];
  /**
   * 本地开关键。默认揭棋自己的键。
   * null 表示不读写开关，保持开启。
   */
  storageKey?: string | null;
}

/**
 * 揭棋音效：Web Audio 播放 R2 上的 MP3。
 * 浏览器自动播放策略要求用户手势后才能出声，因此 AudioContext 在第一次 pointerdown / keydown 时才创建。
 * 其它小游戏可以只取其中几条，避免连带揭棋的静音开关。
 */
export function useJieqiSound(soundBase: string | null, options: UseJieqiSoundOptions = {}) {
  const names = options.names ?? JIEQI_SOUND_NAMES;
  const storageKey = options.storageKey === undefined ? STORAGE_KEY : options.storageKey;
  const enabled = ref(true);
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let decoding: Promise<void> | null = null;
  const rawData = new Map<JieqiSoundName, Promise<ArrayBuffer | null>>();
  const buffers = new Map<JieqiSoundName, AudioBuffer>();

  function prefetch() {
    if (!import.meta.client || !soundBase) return;
    for (const name of names) {
      if (rawData.has(name)) continue;
      rawData.set(
        name,
        fetch(`${soundBase}/${name}.mp3`)
          .then((response) => (response.ok ? response.arrayBuffer() : null))
          .catch(() => null),
      );
    }
  }

  async function decodeAll() {
    prefetch();
    await Promise.all(
      names.map(async (name) => {
        const data = await rawData.get(name);
        if (!data || !context) return;
        try {
          buffers.set(name, await context.decodeAudioData(data.slice(0)));
        } catch {
          // 单个音效解码失败时静默，其余照常
        }
      }),
    );
  }

  function ensureContext() {
    if (!import.meta.client || !soundBase) return null;
    if (!context) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
    }
    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }
    decoding ??= decodeAll();
    return context;
  }

  function unlock() {
    if (enabled.value) ensureContext();
  }

  function startSource(name: JieqiSoundName, options: PlayOptions) {
    if (!context || !master) return;
    const buffer = buffers.get(name);
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    if (options.variation) {
      source.playbackRate.value = 1 + (Math.random() * 2 - 1) * options.variation;
    }
    const gain = context.createGain();
    gain.gain.value = options.volume ?? 1;
    source.connect(gain);
    gain.connect(master);
    source.start(context.currentTime + (options.delay ?? 0));
  }

  function play(name: JieqiSoundName, options: PlayOptions = {}) {
    if (hostContext.muted || !enabled.value || !context) return;
    if (buffers.has(name)) {
      startSource(name, options);
      return;
    }
    if (!decoding) return;
    const requestedAt = performance.now();
    void decoding.then(() => {
      if (performance.now() - requestedAt <= LATE_PLAY_WINDOW_MS) startSource(name, options);
    });
  }

  function haptic(pattern: number | number[]) {
    if (hostContext.muted || !enabled.value || !import.meta.client) return;
    if (typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // 部分 WebView 无权限时会抛错
      }
    }
  }

  function setEnabled(next: boolean) {
    enabled.value = next;
    if (import.meta.client && storageKey) {
      try {
        localStorage.setItem(storageKey, next ? "on" : "off");
      } catch {
        // 隐私模式不可写时忽略
      }
    }
    if (next) {
      ensureContext();
    } else if (context?.state === "running") {
      void context.suspend().catch(() => undefined);
    }
  }

  function toggle() {
    setEnabled(!enabled.value);
  }

  function onFirstGesture() {
    unlock();
    window.removeEventListener("pointerdown", onFirstGesture, true);
    window.removeEventListener("keydown", onFirstGesture, true);
  }

  onMounted(() => {
    if (storageKey) {
      try {
        enabled.value = localStorage.getItem(storageKey) !== "off";
      } catch {
        enabled.value = true;
      }
    }
    if (!soundBase) return;
    const schedule = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 600));
    schedule(() => prefetch());
    window.addEventListener("pointerdown", onFirstGesture, true);
    window.addEventListener("keydown", onFirstGesture, true);
  });

  onBeforeUnmount(() => {
    if (!import.meta.client) return;
    window.removeEventListener("pointerdown", onFirstGesture, true);
    window.removeEventListener("keydown", onFirstGesture, true);
    void context?.close().catch(() => undefined);
    context = null;
    master = null;
  });

  return { enabled, play, haptic, toggle, unlock };
}
