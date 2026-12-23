import { settleSave, shiftSpan } from './gantt-edit';

describe('shiftSpan', () => {
  const span = { start: 10, end: 14 };

  it('moves both ends, or one, which never passes the other', () => {
    expect(shiftSpan(span, 'move', -3)).toEqual({ start: 7, end: 11 });
    expect(shiftSpan(span, 'start', 2)).toEqual({ start: 12, end: 14 });
    expect(shiftSpan(span, 'start', 9)).toEqual({ start: 14, end: 14 });
    expect(shiftSpan(span, 'end', -9)).toEqual({ start: 10, end: 10 });
  });
});

describe('settleSave', () => {
  const run = (save: Parameters<typeof settleSave>[0]): string[] => {
    const log: string[] = [];
    settleSave(
      save,
      () => log.push('done'),
      (error) => log.push(`failed ${error}`),
    );
    return log;
  };

  it('ends once, on a first value or on completion', () => {
    expect(
      run(() => ({
        subscribe: (observer) => {
          observer.next(1);
          observer.next(2);
          observer.complete();
        },
      })),
    ).toEqual(['done']);
    expect(run(() => ({ subscribe: (observer) => observer.complete() }))).toEqual(['done']);
  });

  it('takes an error, a rejection and a throw for a no', async () => {
    expect(run(() => ({ subscribe: (observer) => observer.error('409') }))).toEqual(['failed 409']);
    expect(
      run(() => {
        throw 'thrown';
      }),
    ).toEqual(['failed thrown']);
    const log = run(() => Promise.reject('late'));
    await Promise.resolve();
    expect(log).toEqual(['failed late']);
  });
});
