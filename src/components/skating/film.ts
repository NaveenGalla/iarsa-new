// Test real transparency. Some browsers report VP9 support but ignore alpha.
export async function openFilm(url: string, signal: AbortSignal) {
  const video = document.createElement("video");
  if (
    !video.requestVideoFrameCallback ||
    !video.canPlayType('video/webm; codecs="vp9"')
  )
    return;
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  const dispose = () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
  if (signal.aborted) return;
  signal.addEventListener("abort", dispose, { once: true });
  const ready = await new Promise<boolean>((resolve) => {
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      video.onloadeddata = video.onerror = null;
      signal.removeEventListener("abort", abort);
      resolve(ok);
    };
    const abort = () => finish(false);
    const timer = setTimeout(abort, 5000);
    signal.addEventListener("abort", abort, { once: true });
    video.onloadeddata = () => finish(true);
    video.onerror = abort;
    video.preload = "auto";
    video.src = url;
  });
  if (ready) {
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const ctx = probe.getContext("2d")!;
    ctx.drawImage(video, 0, 0);
    if (ctx.getImageData(0, 0, 1, 1).data[3] === 0) return video;
  }
  signal.removeEventListener("abort", dispose);
  dispose();
}
