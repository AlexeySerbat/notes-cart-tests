import { expect, type Page } from '@playwright/test';
import { credentials } from '../fixtures/credentials';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async login(): Promise<void> {
    await this.page.goto('/login');
    await this.page.locator('#loginform-username').fill(credentials.username);
    await this.page.locator('#loginform-password').fill(credentials.password);
    await this.page.locator('[name="login-button"]').click();
    await expect(this.page.locator('#dropdownUser')).toBeVisible();
  }
}
