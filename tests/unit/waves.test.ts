import { describe, expect, it } from 'vitest';
import { gathering, meetingSpot, updateWave } from '../../src/ai/waves';
import { bridge } from '../../src/field/layout';
import { ai } from '../../src/settings';

const spot = meetingSpot('blue');
const at = (id: string, x: number, z: number, frozen = false) => ({
  id,
  position: { x, z },
  frozen,
});

describe('attacking together (James, play test)', () => {
  it('meets on the team’s own side of the bridge', () => {
    expect(meetingSpot('red').x).toBeLessThan(bridge.minX);
    expect(spot.x).toBeGreaterThan(bridge.maxX);
  });
  it('waits while the attackers gather, and goes when they are all at the meeting spot', () => {
    const far = updateWave(gathering, 'blue', [at('a', spot.x, spot.z), at('b', 100, 35)], 1);
    expect(far.going).toBe(false);
    const all = updateWave(far, 'blue', [at('a', spot.x, spot.z), at('b', spot.x + 1, spot.z)], 1);
    expect(all).toEqual({ going: true, seconds: 0, members: ['a', 'b'] });
  });
  it('does not wait for ever: it goes after the waiting time', () => {
    const waited = { ...gathering, seconds: ai.groupWaitSeconds };
    expect(updateWave(waited, 'blue', [at('a', 100, 35)], 0.1).going).toBe(true);
  });
  it('does not wait for frozen attackers', () => {
    const r = updateWave(gathering, 'blue', [at('a', spot.x, spot.z), at('b', 100, 35, true)], 1);
    expect(r.members).toEqual(['a']);
  });
  it('gathers again when every member of the wave is frozen', () => {
    const going = { going: true, seconds: 10, members: ['a', 'b'] };
    const r = updateWave(going, 'blue', [at('a', 30, 35, true), at('b', 40, 35, true)], 0.1);
    expect(r).toEqual(gathering);
  });
  it('keeps going while a member is across the river', () => {
    const going = { going: true, seconds: 10, members: ['a', 'b'] };
    const r = updateWave(going, 'blue', [at('a', 30, 35), at('b', 40, 35, true)], 0.1);
    expect(r.going).toBe(true);
  });
});
