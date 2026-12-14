import { drawToJpeg } from './image'

export interface CameraDeps {
  getUserMedia: (c: MediaStreamConstraints) => Promise<MediaStream>
  grab: (s: MediaStream, opts?: { mirror?: boolean }) => Promise<Blob>
  wait: (ms: number) => Promise<void>
}

export const SELFIE_DELAY_MS = 1000

export function stopStream(s: MediaStream) {
  s.getTracks().forEach((t) => t.stop())
}

export function openBackCamera(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } },
    audio: false,
  })
}

/** Rückfoto aus dem laufenden Stream, dann Wechsel auf Frontkamera und Selfie nach 1 s. */
export async function captureDual(
  backStream: MediaStream,
  deps: CameraDeps,
  opts: { withSelfie: boolean; onSwitch?: (front: MediaStream) => void },
): Promise<{ back: Blob; front: Blob | null }> {
  const back = await deps.grab(backStream)
  stopStream(backStream)
  if (!opts.withSelfie) return { back, front: null }
  let frontStream: MediaStream
  try {
    frontStream = await deps.getUserMedia({ video: { facingMode: { exact: 'user' } }, audio: false })
  } catch {
    return { back, front: null }
  }
  try {
    opts.onSwitch?.(frontStream)
    await deps.wait(SELFIE_DELAY_MS)
    const front = await deps.grab(frontStream, { mirror: true })
    return { back, front }
  } catch {
    return { back, front: null }
  } finally {
    stopStream(frontStream)
  }
}

/** Echte Abhängigkeiten im Browser: Frame über ein Video-Element greifen. */
export function browserCameraDeps(video: HTMLVideoElement): CameraDeps {
  return {
    getUserMedia: (c) => navigator.mediaDevices.getUserMedia(c),
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    grab: async (s, opts) => {
      if (video.srcObject !== s) {
        video.srcObject = s
        await video.play()
        await new Promise((r) => setTimeout(r, 150))
      }
      return drawToJpeg(video, video.videoWidth, video.videoHeight, { mirror: opts?.mirror })
    },
  }
}
