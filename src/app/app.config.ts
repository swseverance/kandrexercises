import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  CheckOutline,
  CopyOutline,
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
import { NzModalService } from 'ng-zorro-antd/modal';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Resolved route data arrives as component inputs.
    provideRouter(routes, withComponentInputBinding()),
    provideClientHydration(),
    provideHttpClient(withFetch()),
    // Not provided in root by NG-Zorro; the exercise page confirms with it.
    NzModalService,
    provideNzConfig({
      message: { nzMaxStack: 1 },
    }),
    provideNzIcons([
      CheckOutline,
      CopyOutline,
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
