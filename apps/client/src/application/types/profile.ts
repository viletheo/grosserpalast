export type RenamePlayer = (name: string) => Promise<void>;

export type Profile = {
  readonly rename: RenamePlayer;
  readonly repeat: () => Promise<void>;
};
