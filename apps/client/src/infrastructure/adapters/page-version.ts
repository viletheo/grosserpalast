export type IsOutdated = () => Promise<boolean>;

const readPage = async (): Promise<string> => {
  const answer = await fetch("/", { cache: "no-store" });
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.text();
};

export const createIsOutdated =
  (script: string, read: () => Promise<string> = readPage): IsOutdated =>
  async () =>
    !(await read()).includes(new URL(script).pathname);
