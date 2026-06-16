import fixtures from './overdue.fixtures.json';
import { isOverdue, TERMINAL_STATUS_CODES_FOR_OVERDUE } from '../overdue';

describe('isOverdue', () => {
  it.each(fixtures)('$name', (fixture) => {
    expect(
      isOverdue({
        dueAt: fixture.dueAt,
        statusCode: fixture.statusCode,
        now: fixture.now
      })
    ).toBe(fixture.expected);
  });

  it('keeps terminal statuses aligned with Slice 9 canonical rule', () => {
    expect(TERMINAL_STATUS_CODES_FOR_OVERDUE).toEqual(['Closed', 'Rejected']);
  });
});
