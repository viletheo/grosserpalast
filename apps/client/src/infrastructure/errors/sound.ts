export class MissingSoundError extends Error {
  constructor(path: string) {
    super(`There is no sound at ${path}`);
  }
}
