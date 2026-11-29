import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { Seo } from '../../services/seo';

/**
 * Shown for unknown URLs and for exercises that don't exist. The URL stays
 * as typed; the CDN answers those addresses with a 404 status.
 */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, NzButtonModule],
  template: `
    <h1>Page not found</h1>
    <p>There's nothing at this address. It may have moved, or never existed.</p>
    <a nz-button nzType="primary" routerLink="/exercises"
      >Go to the exercises</a
    >
  `,
  styleUrl: './not-found.scss',
})
export class NotFound {
  constructor() {
    inject(Seo).setUnindexedPage('Page not found');
  }
}
