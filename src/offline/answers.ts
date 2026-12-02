// How the offline copy chooses between the network and the saved copy of the game
// (SPEC 17.4). It holds no browser parts, so tests can check it with pretend answers.
//
// - Try the network first, so a new version shows as soon as the iPad is online.
// - Use the saved copy if the network is too slow, fails, or answers with something that
//   is not the game, such as a Wi-Fi sign-in page at a school or a cafe.

/** The parts of a network answer that matter here. A browser Response has them all. */
export interface Answer {
  readonly status: number;
  readonly redirected: boolean;
  readonly url: string;
  clone(): this;
}

/** True if a network answer is the game: a success, from the game's own site, not sent on. */
export function isGameAnswer(answer: Answer, gameOrigin: string): boolean {
  if (answer.status !== 200 || answer.redirected) return false;
  try {
    return new URL(answer.url).origin === gameOrigin;
  } catch {
    return false; // No address at all: not from the game's site.
  }
}

/** Where answers come from. The service worker gives the real ones, and tests pretend. */
export interface Sources<A extends Answer> {
  /** Asks the network. Fails if there is no network. */
  network(): Promise<A>;
  /** The saved copy, if there is one. */
  saved(): Promise<A | undefined>;
  /** Saves a good network answer, for next time. */
  save(answer: A): void;
  /** Waits this many seconds. */
  wait(seconds: number): Promise<void>;
}

/**
 * The answer to give the game: the network's, if it is the game and comes in time, or else
 * the saved copy. With no saved copy, it waits for whatever the network sends. It gives
 * null when there is nothing at all, for example offline before the first visit.
 */
export async function chooseAnswer<A extends Answer>(
  sources: Sources<A>,
  gameOrigin: string,
  waitSeconds: number,
): Promise<A | null> {
  const network = sources.network().then(
    (answer) => answer,
    () => null,
  );
  const good = (answer: A | null) => (answer && isGameAnswer(answer, gameOrigin) ? answer : null);
  const inTime = good(await Promise.race([network, sources.wait(waitSeconds).then(() => null)]));
  if (inTime) {
    sources.save(inTime.clone());
    return inTime;
  }
  const copy = await sources.saved();
  if (copy) return copy;
  const late = await network;
  if (late && good(late)) sources.save(late.clone());
  return late;
}
