export type SpotMemory<Own> = {
  readonly find: (spot: number, way: number) => Own | undefined;
  readonly keep: (spot: number, way: number, own: Own) => Own;
};

const WIDE = 2 ** 17;

export const spotKey = (x: number, y: number, z: number): number =>
  ((Math.round(x) + WIDE / 2) * WIDE + (Math.round(y) + WIDE / 2)) * WIDE + (Math.round(z) + WIDE / 2);

export const wayKeyOf = (x: number, y: number, z: number): number =>
  ((Math.round(x) + 32) * 64 + (Math.round(y) + 32)) * 64 + (Math.round(z) + 32);

const placeOf = (spot: number, way: number, mask: number): number => {
  const low = spot % 4294967296 | 0;
  const high = (spot / 4294967296) | 0;
  let hash = Math.imul(low ^ Math.imul(high, 0x9e3779b1) ^ Math.imul(way, 0x85ebca6b), 0xc2b2ae35);
  hash ^= hash >>> 15;
  return hash & mask;
};

export const createSpotMemory = <Own>(): SpotMemory<Own> => {
  let size = 1024;
  let count = 0;
  let spots = new Float64Array(size).fill(-1);
  let ways = new Int32Array(size);
  let owned: Own[] = new Array(size);
  const slotOf = (spot: number, way: number): number => {
    let at = placeOf(spot, way, size - 1);
    while (spots[at] !== -1 && (spots[at] !== spot || ways[at] !== way)) at = (at + 1) & (size - 1);
    return at;
  };
  const put = (spot: number, way: number, own: Own) => {
    const at = slotOf(spot, way);
    spots[at] = spot;
    ways[at] = way;
    owned[at] = own;
  };
  const grow = () => {
    const [oldSpots, oldWays, oldOwned] = [spots, ways, owned];
    size *= 4;
    spots = new Float64Array(size).fill(-1);
    ways = new Int32Array(size);
    owned = new Array(size);
    oldSpots.forEach((spot, at) => {
      if (spot !== -1) put(spot, oldWays[at] as number, oldOwned[at] as Own);
    });
  };
  return {
    find(spot, way) {
      const at = slotOf(spot, way);
      return spots[at] === -1 ? undefined : owned[at];
    },
    keep(spot, way, own) {
      count += 1;
      if (count > size * 0.5) grow();
      put(spot, way, own);
      return own;
    },
  };
};
