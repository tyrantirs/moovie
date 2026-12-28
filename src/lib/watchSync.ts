// Pure sync-correction planner for Watch Together.
//
// Goal: keep guests at the host's position WITHOUT causing buffering.
// - Small drift -> temporary playback-rate nudge (no seek, no rebuffer)
// - Large drift / discrete host seek -> one hard seek
// - While a guest appears stalled (no position report for >6s, likely
//   buffering), heartbeat corrections are skipped entirely; discrete
//   host pause/seek still apply.

export type SyncPlan =
  | { kind: 'ignore' }
  | {
      kind: 'command';
      action: 'play' | 'pause' | 'seek';
      seek: boolean;
      position: number;
      /** Multiplier on the viewer's own playback rate (1 = restore). */
      rateAdjust: number;
      hardSeek: boolean;
    };

export interface SyncPlanInput {
  action: 'play' | 'pause' | 'seek';
  heartbeat: boolean;
  /** Host position extrapolated to now. */
  target: number;
  guestPosition: number;
  guestPlaying: boolean;
  /** No position report from this guest recently (probably buffering). */
  guestStale: boolean;
  toleranceSec: number;
  lastRateAdjust: number;
  now: number;
  lastHardSeekAt: number;
}

const HARD_SEEK_COOLDOWN_MS = 4000;
const SOFT_DRIFT_MAX_SEC = 2;

function rateAdjustFor(drift: number): number {
  // drift > 0 = guest behind (speed up), drift < 0 = ahead (slow down).
  if (drift > 0) return drift > SOFT_DRIFT_MAX_SEC - 0.5 ? 1.15 : 1.08;
  return drift < -(SOFT_DRIFT_MAX_SEC - 0.5) ? 0.9 : 0.95;
}

export function planSyncCommand(input: SyncPlanInput): SyncPlan {
  const drift = input.target - input.guestPosition;
  const absDrift = Math.abs(drift);

  // Discrete host pause: pause now; seek only if meaningfully off-position.
  if (input.action === 'pause') {
    return {
      kind: 'command',
      action: 'pause',
      seek: absDrift > input.toleranceSec,
      position: input.target,
      rateAdjust: 1,
      hardSeek: false,
    };
  }

  // Discrete host seek: always jump (one unavoidable buffering moment),
  // preserve play state, restore personal rate.
  if (input.action === 'seek') {
    return { kind: 'command', action: 'seek', seek: true, position: input.target, rateAdjust: 1, hardSeek: true };
  }

  // action === 'play'
  if (input.heartbeat && input.guestStale) return { kind: 'ignore' };

  if (!input.guestPlaying) {
    // Discrete play (or heartbeat while guest is paused): seek + play.
    return { kind: 'command', action: 'play', seek: true, position: input.target, rateAdjust: 1, hardSeek: true };
  }

  // Guest already playing: correct drift without seeking whenever possible.
  if (absDrift <= Math.max(0.3, input.toleranceSec * 0.5)) {
    return input.lastRateAdjust !== 1
      ? { kind: 'command', action: 'seek', seek: false, position: input.target, rateAdjust: 1, hardSeek: false }
      : { kind: 'ignore' };
  }
  if (absDrift <= SOFT_DRIFT_MAX_SEC) {
    return { kind: 'command', action: 'seek', seek: false, position: input.target, rateAdjust: rateAdjustFor(drift), hardSeek: false };
  }
  if (!input.heartbeat) {
    return { kind: 'command', action: 'play', seek: true, position: input.target, rateAdjust: 1, hardSeek: true };
  }
  // Heartbeat with large drift: hard-seek, but not more often than the
  // cooldown (a fresh seek itself causes buffering; riding the rate
  // nudge for a few seconds is cheaper than repeated seeks).
  if (input.now - input.lastHardSeekAt < HARD_SEEK_COOLDOWN_MS && absDrift <= 5) {
    return { kind: 'command', action: 'seek', seek: false, position: input.target, rateAdjust: rateAdjustFor(drift), hardSeek: false };
  }
  return { kind: 'command', action: 'seek', seek: true, position: input.target, rateAdjust: 1, hardSeek: true };
}
