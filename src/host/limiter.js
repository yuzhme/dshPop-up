// Small shared scheduler for bounded Host work. It does not cancel an in-flight task:
// aborting only removes a queued waiter; a started task releases its slot in finally.
export class BoundedScheduler {
  constructor({ total, otherMax = Number.POSITIVE_INFINITY }) {
    this.total = total;
    this.otherMax = otherMax;
    this.active = 0;
    this.activeOther = 0;
    this.priority = [];
    this.other = [];
  }

  run(task, { priority = false, other = false, signal } = {}) {
    if (signal?.aborted) return Promise.reject(signal.reason ?? abortError());
    return new Promise((resolve, reject) => {
      const entry = { task, priority, other, signal, resolve, reject, started: false, cancelled: false, cleanup: undefined };
      const onAbort = () => {
        if (entry.started || entry.cancelled) return;
        entry.cancelled = true;
        entry.cleanup?.();
        reject(signal.reason ?? abortError());
        this.pump();
      };
      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
        entry.cleanup = () => signal.removeEventListener('abort', onAbort);
      }
      (priority ? this.priority : this.other).push(entry);
      this.pump();
    });
  }

  canStart(entry) {
    return this.active < this.total && (!entry.other || this.activeOther < this.otherMax);
  }

  pump() {
    while (true) {
      let queue = this.priority;
      let index = queue.findIndex(entry => !entry.cancelled && this.canStart(entry));
      if (index < 0) {
        queue = this.other;
        index = queue.findIndex(entry => !entry.cancelled && this.canStart(entry));
      }
      if (index < 0) return;
      const [entry] = queue.splice(index, 1);
      this.start(entry);
    }
  }

  start(entry) {
    entry.started = true;
    entry.cleanup?.();
    this.active += 1;
    if (entry.other) this.activeOther += 1;
    Promise.resolve().then(entry.task).then(entry.resolve, entry.reject).finally(() => {
      this.active -= 1;
      if (entry.other) this.activeOther -= 1;
      this.pump();
    });
  }
}

function abortError() {
  return new DOMException('Aborted', 'AbortError');
}
