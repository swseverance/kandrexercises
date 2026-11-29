import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { NotFound } from './not-found';

describe('NotFound', () => {
  function create() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });

    return TestBed.createComponent(NotFound);
  }

  it('says the page was not found', () => {
    const fixture = create();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1').textContent).toBe(
      'Page not found',
    );
  });

  it('asks search engines not to index the page', () => {
    create();

    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe(
      'noindex',
    );
  });
});
