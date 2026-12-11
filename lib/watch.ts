// Single flight; ticks on a 30-second cadence, skipping ticks while a check is busy.
export function createWatch(task: (signal: AbortSignal)=>Promise<void>, onStop:()=>void, intervalMs=30_000, durationMs=300_000) {
  const controller = new AbortController();
  let active=true, busy=false;
  const endsAt=Date.now()+durationMs;
  const stop = () => {if (!active) return; active=false; clearInterval(interval);clearTimeout(deadline);controller.abort();onStop();};
  const run = async () => {
    if (Date.now()>=endsAt) {stop();return;}
    if (!active || busy) return;
    busy=true;
    try {await task(controller.signal);} catch { /* caller displays errors; cancellation is expected */ }
    finally {busy=false;}
  };
  const interval=setInterval(()=>void run(),intervalMs);
  const deadline=setTimeout(stop,durationMs);
  void run();
  return stop;
}
