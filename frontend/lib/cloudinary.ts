// Cloudinary delivery URL helpers. URLs look like
// https://res.cloudinary.com/<cloud>/<image|video>/upload/v123/folder/id.ext
// We insert transformations right after "/upload/".

function isCloudinary(url: string) {
  return url.includes("res.cloudinary.com") && url.includes("/upload/");
}

function withTransform(url: string, transform: string) {
  return url.replace("/upload/", `/upload/${transform}/`);
}

function replaceExt(url: string, ext: string) {
  return url.replace(/\.[a-z0-9]+(\?.*)?$/i, `.${ext}`);
}

/** Responsive image (auto format → converts HEIC etc. to something browsers show). */
export function imageUrl(url: string, width = 640): string {
  if (!isCloudinary(url)) return url;
  return withTransform(url, `f_auto,q_auto,c_limit,w_${width}`);
}

/** Square crop, used for avatar + bubble covers. */
export function squareUrl(url: string, size = 200): string {
  if (!isCloudinary(url)) return url;
  return withTransform(url, `f_auto,q_auto,c_fill,g_auto,w_${size},h_${size}`);
}

/** Video transcoded to H.264 mp4 so iPhone .mov/HEVC files play everywhere. */
export function videoUrl(url: string, width = 720): string {
  if (!isCloudinary(url)) return url;
  return replaceExt(withTransform(url, `q_auto,vc_h264,c_limit,w_${width}`), "mp4");
}

/** First frame of a video as a jpg poster. */
export function videoPoster(url: string, width = 720): string {
  if (!isCloudinary(url)) return "";
  return replaceExt(withTransform(url, `so_0,f_jpg,q_auto,c_limit,w_${width}`), "jpg");
}

/** Audio as mp3 so every browser can play it. */
export function audioUrl(url: string): string {
  if (!isCloudinary(url)) return url;
  return replaceExt(url, "mp3");
}
