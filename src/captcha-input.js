export function createCaptchaPointerQueue(send, onError = () => {}) {
  let generation = 0;
  let active = false;
  const pending = [];
  let idleResolvers = [];

  const settleIdle = () => {
    if (active || pending.length) return;
    const resolvers = idleResolvers;
    idleResolvers = [];
    for (const resolve of resolvers) resolve();
  };

  const pump = async () => {
    if (active) return;
    active = true;
    const currentGeneration = generation;
    try {
      while (currentGeneration === generation && pending.length) {
        const action = pending.shift();
        try {
          await send(action);
        } catch (error) {
          onError(error);
        }
      }
    } finally {
      active = false;
      if (pending.length) void pump();
      else settleIdle();
    }
  };

  return {
    push(action) {
      if (action.type === 'move' && pending.at(-1)?.type === 'move') pending[pending.length - 1] = action;
      else pending.push(action);
      void pump();
    },
    reset() {
      generation += 1;
      pending.length = 0;
    },
    idle() {
      if (!active && pending.length === 0) return Promise.resolve();
      return new Promise((resolve) => idleResolvers.push(resolve));
    },
  };
}
