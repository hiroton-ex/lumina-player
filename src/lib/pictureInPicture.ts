export function pipSupported(): boolean {
  return (
    typeof document !== "undefined" &&
    "pictureInPictureEnabled" in document &&
    document.pictureInPictureEnabled
  );
}

export async function togglePictureInPicture(
  video: HTMLVideoElement | null
): Promise<"entered" | "exited" | "unsupported" | "error"> {
  if (!video || !pipSupported()) return "unsupported";
  try {
    if (document.pictureInPictureElement === video) {
      await document.exitPictureInPicture();
      return "exited";
    }
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    }
    await video.requestPictureInPicture();
    return "entered";
  } catch {
    return "error";
  }
}