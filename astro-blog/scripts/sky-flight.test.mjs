import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, finish, newFlight, starCount } from '../src/lib/games/sky-flight/course.ts';

for (const mode of ['side', 'front']) {
  test(mode + ' can collect every star and finish unharmed', () => {
    for (const dt of [1 / 60, 1 / 20]) {
      const flight = newFlight(mode);
      const path = flight.items.filter(item => item.kind === 'star').reverse();
      assert.equal(path.length, starCount);
      for (const target of path) {
        while (flight.time < target.at) advance(flight, dt, target);
      }
      while (flight.time < finish) advance(flight, dt, flight);
      assert.equal(flight.stars, 40);
      assert.equal(flight.hearts, 3);
      assert.equal(flight.time, finish);
    }
  });

  test(mode + ' requires steering even at the edges', () => {
    for (const x of mode === 'side' ? [0] : [-1, 0, 1]) {
      for (const y of [-1, 0, 1]) {
        const flight = newFlight(mode);
        while (flight.time < finish && flight.hearts) advance(flight, 1 / 30, { x, y });
        assert.equal(flight.hearts, 0);
        assert.ok(flight.time < finish);
      }
    }
  });
}

test('a collision gives temporary protection and restarting resets the course', () => {
  const flight = newFlight('front');
  flight.items = [.1, .25, 2].map(at => ({ kind: 'rock', x: 0, y: 0, at }));
  while (flight.time < 1) advance(flight, .02, flight);
  assert.equal(flight.hearts, 2);
  while (flight.time < 2) advance(flight, .02, flight);
  assert.equal(flight.hearts, 1);
  const next = newFlight('front');
  assert.equal(next.hearts, 3);
  assert.ok(next.items.every(item => !item.taken));
});

test('lateral movement only applies in first-person view', () => {
  for (const mode of ['side', 'front']) {
    const f = newFlight(mode);
    for (let i = 0; i < 60; i++) advance(f, 1 / 60, { x: 2, y: -2 });
    assert.equal(f.x, mode === 'front' ? 1 : 0);
    assert.equal(f.y, -1);
  }
});
