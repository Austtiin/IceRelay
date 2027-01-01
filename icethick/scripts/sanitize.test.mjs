import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textProblem } from '../lib/sanitize.ts';

test('accepts real ice notes', () => {
  for (const text of ['', '1/2 inch of slush', '< 1" near shore', 'Assawa Lake', "Mille Lacs: 7:30 a.m. #4 & 5'", '10 10 10 inches'])
    assert.equal(textProblem(text, 'Notes'), '', text);
});

test('explains text the API would reject', () => {
  for (const text of ['see www.example.com', 'me@example.com', 'ice ice ice ice', 'aaaaaaaaaaaa', '$20 a day', 'auger for sale', 'sh1t ice', 'damn/cold'])
    assert.notEqual(textProblem(text, 'Notes'), '', text);
});
