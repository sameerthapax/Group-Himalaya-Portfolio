// The hero camera's arrival, driven by the intro and read by Range every frame.
// On any arrival without the intro it stays at rest.
export const flight = {
  // 1 is high above the range looking straight down, 0 is the resting view.
  amount: 0,
  // Below 1 the overhead view is pulled back, while the intro's map closes in on it.
  zoom: 1,
  // True while the intro still hides the page, so nothing needs drawing.
  covered: false,
}
