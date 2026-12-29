export type Waiting = {
  readonly waited: number;
  readonly arrived: number;
  readonly calm: number;
};

export const CURTAIN = { least: 2.4, longest: 6, calm: 14, slowest: 0.05, late: 9 } as const;

export const AWAITED: Waiting = { waited: 0, arrived: 0, calm: 0 };

export const waitedOn = (
  { waited, arrived, calm }: Waiting,
  seconds: number,
  { isConnected, isReady }: { readonly isConnected: boolean; readonly isReady: boolean },
): Waiting => ({
  waited: waited + seconds,
  arrived: isConnected ? arrived + seconds : 0,
  calm: isConnected && isReady && seconds < CURTAIN.slowest ? calm + 1 : 0,
});

export const isOver = ({ waited, arrived, calm }: Waiting): boolean =>
  waited >= CURTAIN.least && arrived > 0 && (calm >= CURTAIN.calm || arrived >= CURTAIN.longest);

export const isLate = ({ waited, arrived }: Waiting): boolean => arrived === 0 && waited >= CURTAIN.late;
