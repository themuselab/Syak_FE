type Target = { injectJavaScript(script: string): void };

export function createResumeProbe(target: () => Target | null, recover: () => void, isActive: () => boolean = () => true) {
  let background = false;
  let lost = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = '';
  let serial = 0;
  function cancel() {
    clearTimeout(timer);
    pending = '';
  }
  function change(state: string) {
    if (state !== 'active') {
      if (state === 'background') background = true;
      cancel();
      return;
    }
    if (lost) {
      lost = background = false;
      recover();
      return;
    }
    if (!background) return;
    background = false;
    const view = target();
    if (!view) return;
    const id = pending = `health-${Date.now()}-${++serial}`;
    function send(retry: boolean) {
      timer = setTimeout(() => {
        if (pending !== id) return;
        if (target() !== view) return cancel();
        if (!retry) return send(true);
        cancel();
        recover();
      }, 5000);
      view?.injectJavaScript(`window.ReactNativeWebView.postMessage(JSON.stringify({health:${JSON.stringify(id)}}));true;`);
    }
    send(false);
  }
  function acknowledge(id: string) {
    if (!id || id !== pending) return false;
    cancel();
    return true;
  }
  // The OS reported that the renderer died. No probe is needed: reload now, or on return.
  function terminated() {
    cancel();
    if (isActive()) recover();
    else lost = true;
  }
  return { change, cancel, acknowledge, terminated };
}
