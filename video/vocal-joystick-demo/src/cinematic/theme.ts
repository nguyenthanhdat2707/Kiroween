import { Easing, interpolate } from "remotion";
export const theme = {
  black: "#101110",
  ivory: "#e6dfcf",
  amber: "#c59350",
  serif: "FilmSerif",
  sans: "FilmSans",
};
export const timing = {
  first: 180,
  research: 240,
  closing: 240,
  total: 660,
  fps: 30,
  markStart: 28,
  markEnd: 148,
  firstTextIn: 82,
  firstTextOut: 164,
  researchIn: 25,
  researchOut: 132,
  modernIn: 151,
  closingText: 100,
  nameIn: 156,
  fadeOut: 210,
};
export const ease = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.42, 0, 0.25, 1),
  });
// One unbroken gesture, extended across the three scenes. The shape is metaphor, not captured input.
export const strokePath =
  "M 290 704 C 408 700 465 622 541 580 C 609 542 675 554 697 600 C 727 666 638 696 608 639 C 569 564 740 499 868 524 C 967 544 999 625 1110 631 C 1210 639 1277 588 1390 586";
