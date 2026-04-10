// Module-level store — persists across client-side navigation
let _videoUrl: string | null = null;

export function setVideoUrl(url: string) {
  _videoUrl = url;
}

export function getVideoUrl(): string | null {
  return _videoUrl;
}
