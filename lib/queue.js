// FIFO task queue that keeps up to `concurrency` workers busy until it is empty.
export function createQueue(worker, concurrency) {
  const limit = Math.max(1, Math.floor(Number(concurrency)) || 1);
  const waiting = [];
  let active = 0;

  function pump() {
    while (active < limit && waiting.length) {
      const task = waiting.shift();
      active++;
      Promise.resolve()
        .then(() => worker(task))
        .catch((e) => console.error(`Task failed: ${e.message}`))
        .finally(() => {
          active--;
          pump();
        });
    }
  }

  return {
    push(...tasks) {
      for (const task of tasks) waiting.push(task);
      pump();
    },
    get size() { return waiting.length; },
    get active() { return active; }
  };
}
