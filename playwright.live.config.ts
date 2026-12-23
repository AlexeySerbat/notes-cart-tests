import { defineConfig } from '@playwright/test';
import localConfig from './playwright.config';

export default defineConfig({
  ...localConfig,
  webServer: undefined,
  use: {
    ...localConfig.use,
    baseURL: process.env.BASE_URL ?? 'https://enotes.pointschool.ru',
  },
});
