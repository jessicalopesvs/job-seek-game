// Open the game with ?debug to draw physics bodies and the movement overlay.
export const DEBUG = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).has('debug');
