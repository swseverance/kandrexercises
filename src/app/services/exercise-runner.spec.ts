import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ExerciseSource } from '../../models/exercise';
import { ExerciseRunner } from './exercise-runner';

// Compiling and running needs a real browser and the compiler itself, so
// only what happens around that is tested here.
describe('ExerciseRunner', () => {
  function setup(platform: 'browser' | 'server' = 'browser') {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: platform }],
    });

    return TestBed.inject(ExerciseRunner);
  }

  it('leaves a failed preload for the first submission to report', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    // jsdom isn't cross-origin isolated, so the compiler can't load.
    setup().preload();
    await new Promise((resolve) => setTimeout(resolve));

    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('gives code back unformatted for now', async () => {
    expect(await setup().format('int  main(){}')).toBe('int  main(){}');
  });

  it('runs nothing while prerendering', async () => {
    expect(
      await setup('server').submit({} as ExerciseSource, 'code'),
    ).toBeNull();
  });

  it('refuses to run on a page that is not cross-origin isolated', async () => {
    const runner = setup();

    // jsdom isn't.
    await expect(runner.submit({} as ExerciseSource, 'code')).rejects.toThrow(
      'not cross-origin isolated',
    );
    expect(runner.compilerDownload()).toBeNull();
  });
});
