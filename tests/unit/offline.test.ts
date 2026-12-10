import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Answer, chooseAnswer, isGameAnswer, type Sources } from '../../src/offline/answers';
import { offline } from '../../src/settings';

const site = 'https://example.github.io';

/** A pretend network answer. */
function answer(name: string, over: Partial<Answer> = {}): Answer & { name: string } {
  const a = { name, status: 200, redirected: false, url: `${site}/game/`, ...over };
  return { ...a, clone: () => answer(name, over) } as Answer & { name: string };
}

type Pretend = ReturnType<typeof answer>;

/**
 * A pretend clock: 1 second is 1 millisecond. The tests use Vitest's fake timers, so the
 * timers always run in the right order, even when the computer is busy (Dad, phase 17).
 */
const after = (seconds: number) => new Promise<void>((done) => setTimeout(done, seconds));

/** Pretend sources. The network answers after networkSeconds, or fails if it is null. */
function sources(
  network: Pretend | null,
  networkSeconds: number,
  saved?: Pretend,
): Sources<Pretend> & { savedNames: string[] } {
  const savedNames: string[] = [];
  return {
    savedNames,
    network: async () => {
      await after(networkSeconds);
      if (!network) throw new Error('No network');
      return network;
    },
    saved: async () => saved,
    save: (a) => savedNames.push(a.name),
    wait: after,
  };
}

/** Chooses an answer, running the fake clock until every timer is done. */
async function choose(s: Sources<Pretend>): Promise<Pretend | null> {
  const chosen = chooseAnswer(s, site, offline.networkWaitSeconds) as Promise<Pretend | null>;
  await vi.runAllTimersAsync();
  return chosen;
}

describe('the offline copy (SPEC 17.4)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it('uses the network when it answers with the game in time, and saves it', async () => {
    const s = sources(answer('new'), 1, answer('old'));
    expect((await choose(s))?.name).toBe('new');
    expect(s.savedNames).toEqual(['new']);
  });
  it('uses the saved copy when there is no network', async () => {
    expect((await choose(sources(null, 0, answer('old'))))?.name).toBe('old');
  });
  it('uses the saved copy when the network is too slow', async () => {
    const slow = offline.networkWaitSeconds + 1;
    expect((await choose(sources(answer('new'), slow, answer('old'))))?.name).toBe('old');
  });
  it('uses the saved copy instead of a Wi-Fi sign-in page', async () => {
    const signIn = answer('sign-in', { redirected: true, url: 'https://wifi.example.com/' });
    const s = sources(signIn, 0, answer('old'));
    expect((await choose(s))?.name).toBe('old');
    expect(s.savedNames).toEqual([]);
  });
  it('with no saved copy, waits for whatever the network sends', async () => {
    const slow = offline.networkWaitSeconds + 1;
    expect((await choose(sources(answer('new'), slow)))?.name).toBe('new');
    expect(await choose(sources(null, 0))).toBeNull();
  });
});

describe('telling the game from something else', () => {
  it('is the game only for a success from the game site that was not sent on', () => {
    expect(isGameAnswer(answer('a'), site)).toBe(true);
    expect(isGameAnswer(answer('a', { status: 404 }), site)).toBe(false);
    expect(isGameAnswer(answer('a', { redirected: true }), site)).toBe(false);
    expect(isGameAnswer(answer('a', { url: 'https://login.example.com/' }), site)).toBe(false);
    expect(isGameAnswer(answer('a', { url: '' }), site)).toBe(false);
  });
});
