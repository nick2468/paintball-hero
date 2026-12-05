import { describe, expect, it } from 'vitest';
import { firstOrders, switchOrder, updateOrders } from '../../src/ai/orders';

const redBehind = { red: 15, blue: 35 };

describe('squad leader orders (SPEC 11.1)', () => {
  it('starts with Attack for both teams', () => {
    expect(firstOrders.order).toEqual({ red: 'attack', blue: 'attack' });
  });
  it('does not change the order before the 5 seconds are up', () => {
    const o = updateOrders(firstOrders, redBehind, 4.9, null);
    expect(o.order.red).toBe('attack');
  });
  it('says Defend to a team with fewer points, and Attack to the other, every 5 seconds', () => {
    const o = updateOrders(firstOrders, redBehind, 5, null);
    expect(o.order).toEqual({ red: 'defend', blue: 'attack' });
    expect(o.checkIn).toBeCloseTo(5);
  });
  it('says Attack when the points are the same', () => {
    const defending = { order: { red: 'defend' as const, blue: 'defend' as const }, checkIn: 0.1 };
    expect(updateOrders(defending, { red: 25, blue: 25 }, 0.2, null).order).toEqual({
      red: 'attack',
      blue: 'attack',
    });
  });
  it('leaves the order of a team led by the player alone (James, SPEC 18.14)', () => {
    const o = updateOrders(firstOrders, redBehind, 5, 'red');
    expect(o.order).toEqual({ red: 'attack', blue: 'attack' });
  });
  it('lets the player switch between Attack and Defend', () => {
    const once = switchOrder(firstOrders, 'red');
    expect(once.order).toEqual({ red: 'defend', blue: 'attack' });
    expect(switchOrder(once, 'red').order.red).toBe('attack');
  });
});
