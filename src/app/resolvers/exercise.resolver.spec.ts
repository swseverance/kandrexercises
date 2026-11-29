import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  RouterStateSnapshot,
} from '@angular/router';
import { exerciseResolver } from './exercise.resolver';

function resolve(id: string) {
  const route = {
    paramMap: convertToParamMap({ id }),
  } as ActivatedRouteSnapshot;

  return TestBed.runInInjectionContext(() =>
    exerciseResolver(route, {} as RouterStateSnapshot),
  );
}

describe('exerciseResolver', () => {
  it('resolves the exercise with that id', async () => {
    const exercise = await resolve('1-1');

    expect(exercise).toMatchObject({ id: '1-1', title: 'Hello, world' });
  });

  it("resolves null when there's no such exercise", async () => {
    expect(await resolve('9-99')).toBeNull();
  });
});
