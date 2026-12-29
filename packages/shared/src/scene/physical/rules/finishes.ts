import { greyscale, layered, noise } from "./pixels.js";

export const masonry = (courses: number, rows: number, offset: number, contrast: number) => {
  const pits = layered(21, 4, 13);
  const grain = noise(144, 17);
  const blocks = noise(16, 35);
  return greyscale(256, 256, (u, v) => {
    const y = v * rows;
    const x = u * courses + (Math.floor(y) % 2) * offset;
    const dx = (x % 1) / courses;
    const dy = (y % 1) / rows;
    const seam = Math.min(dx, dy, 1 / courses - dx, 1 / rows - dy);
    const shade = seam < 0.004 ? -contrast : Math.min(dx, 1 / rows - dy) < 0.009 ? 0.15 : 0;
    return 0.68 + shade + pits(u, v) * 0.19 + grain(u, v) * 0.09
      + blocks((Math.floor(x) % courses) / 16, Math.floor(y) / 16) * 0.12;
  });
};

export const strata = (ice: boolean) => {
  const cracks = layered(3, 4, 91);
  const chips = layered(17, 4, 32);
  return greyscale(256, 256, (u, v) => {
    const lift = cracks(u, v);
    const band = (v * 8 + 1.55 * lift + 0.09 * chips(u, v)) % 1;
    const edge = Math.abs(lift - 0.45);
    return ice
      ? 0.47 + 0.64 * lift + 0.3 * Math.exp(-55 * edge) + 0.14 * chips(v, u)
      : 0.48 + 0.35 * lift + 0.26 * chips(u, v) + 0.14 * band
        - 0.17 * Math.exp(-26 * band) + 0.06 * Math.sin(18.85 * band);
  });
};

export const ground = (coarse: number, fine: number) => {
  const patches = layered(5, 4, 47);
  const grain = noise(160, 31);
  return greyscale(256, 256, (u, v) =>
    0.96 - coarse * patches(u, v) - fine * grain(u, v) + 0.04 * Math.sin(25.13274 * u + 14 * patches(v, u)),
  );
};

export const timber = () => {
  const knots = noise(5, 18);
  const lines = noise(64, 29);
  return greyscale(256, 256, (u, v) =>
    0.65 + 0.23 * lines(u, Math.sin(v * Math.PI * 2) * 0.025 + 0.5) + 0.07 * Math.sin(226.19467 * u + 10 * knots(u, v)),
  );
};
