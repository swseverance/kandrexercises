import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  GithubOutline,
  LoginOutline,
  LogoutOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
  MoonOutline,
  RightOutline,
  SunOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzConfig } from 'ng-zorro-antd/core/config';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Resolved route data arrives as component inputs.
    provideRouter(routes, withComponentInputBinding()),
    provideClientHydration(),
    provideHttpClient(withFetch()),
    provideNzConfig({
      message: { nzMaxStack: 1 },
    }),
    provideNzIcons([
      GithubOutline,
      LoginOutline,
      LogoutOutline,
      MenuFoldOutline,
      MenuUnfoldOutline,
      MoonOutline,
      // nz-collapse's arrow.
      RightOutline,
      SunOutline,
    ]),
  ],
};
