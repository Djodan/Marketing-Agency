// Click-to-load YouTube (privacy-enhanced youtube-nocookie domain); nothing loads from YouTube before the click.
import { VIDEO_ID } from '../config.js';

export function initVideos(root = document) {
  root.querySelectorAll('[data-video]').forEach(box => {
    box.querySelector('.video__poster')?.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(VIDEO_ID)}?autoplay=1&rel=0`;
      f.title = 'Placeholder video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.className = 'video__frame';
      box.replaceChildren(f);
      f.focus();
    }, { once: true });
  });
}
