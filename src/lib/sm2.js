// SM-2 Spaced Repetition Scheduler tailored for USMLE vignette mastery.
// Quality mapping:
//   1 = Again (forgot / missed — reset interval)
//   2 = Hard  (barely recalled — short interval)
//   3 = Good  (solid recall — standard progression)
//   4 = Easy  (effortless recall — accelerated interval)

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSM2() {
  return {
    reps: 0,
    interval: 0, // days
    ease: 2.5,
    lapses: 0,
    dueAt: Date.now(),
    lastReviewedAt: null,
    lastRating: null,
  };
}

export function reviewSM2(prev, rating, now = Date.now()) {
  const cur = prev ? { ...prev } : createInitialSM2();
  let { reps, interval, ease, lapses } = cur;

  if (rating <= 1) {
    // Again: re-queue in 10 minutes / tomorrow
    reps = 0;
    interval = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
    return {
      reps,
      interval: 0,
      ease: Number(ease.toFixed(2)),
      lapses,
      dueAt: now + 10 * 60 * 1000, // 10 minutes
      lastReviewedAt: now,
      lastRating: 1,
    };
  }

  if (rating === 2) {
    // Hard
    if (reps === 0) interval = 1;
    else interval = Math.max(1, Math.round(interval * 1.2));
    reps += 1;
    ease = Math.max(1.3, ease - 0.15);
  } else if (rating === 3) {
    // Good
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.max(2, Math.round(interval * ease));
    reps += 1;
  } else {
    // Easy (4)
    if (reps === 0) interval = 4;
    else if (reps === 1) interval = 7;
    else interval = Math.max(4, Math.round(interval * ease * 1.3));
    reps += 1;
    ease = Math.min(3.2, ease + 0.15);
  }

  return {
    reps,
    interval,
    ease: Number(ease.toFixed(2)),
    lapses,
    dueAt: now + interval * DAY_MS,
    lastReviewedAt: now,
    lastRating: rating,
  };
}

export function previewIntervals(prev) {
  return {
    1: '10m',
    2: formatInterval(reviewSM2(prev, 2).interval),
    3: formatInterval(reviewSM2(prev, 3).interval),
    4: formatInterval(reviewSM2(prev, 4).interval),
  };
}

export function formatInterval(days) {
  if (!days || days <= 0) return '10m';
  if (days < 30) return `${days}d`;
  const mo = days / 30;
  return mo >= 12 ? `${(days / 365).toFixed(1)}y` : `${mo.toFixed(1)}mo`;
}

export function isDueNow(sm2, now = Date.now()) {
  if (!sm2 || !sm2.dueAt) return false;
  return sm2.dueAt <= now;
}

export function getDueLabel(sm2, now = Date.now()) {
  if (!sm2 || !sm2.lastReviewedAt) return 'New';
  const diff = sm2.dueAt - now;
  if (diff <= 0) return 'Due now';
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `In ${mins}m`;
  const hrs = Math.round(diff / 3600000);
  if (hrs < 48) return `In ${hrs}h`;
  return `In ${Math.round(diff / DAY_MS)}d`;
}
