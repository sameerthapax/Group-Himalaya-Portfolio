// The hero camera's arrival, driven by the intro and read by Range every frame.
// On any arrival without the intro it stays at rest.
export const flight = {
  // 1 is high over the map of Nepal looking straight down, 0 is the resting view.
  amount: 0,
  // The intro's own view of the map, which the camera starts from: the world
  // point in the middle of the window and the world units across its width.
  wide: { x: 0, z: 0, span: 300 },
  // Set by Range while its scene is up: where in the window, in px, the camera
  // draws a point of the ground at the current amount.
  place: null as ((x: number, z: number) => { x: number; y: number }) | null,
  // True while the intro still hides the page, so nothing needs drawing.
  covered: false,
}
