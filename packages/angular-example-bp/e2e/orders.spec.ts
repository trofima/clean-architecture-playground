import { type Page, expect, test } from '@playwright/test';
import { restoreBackendData } from './backend';

// Every test starts with the dummy backend's seed data
test.beforeEach(() => restoreBackendData());

const orderRows = (page: Page) => page.getByRole('row').filter({ has: page.getByRole('cell') });
// A footer inside a section is no landmark, so it is found within the order list region
const footer = (page: Page) => page.getByRole('region', { name: 'Order list' }).locator('footer');

test('lists the orders page by page', async ({ page }) => {
  await page.goto('/');

  await expect(orderRows(page)).toHaveCount(10);
  await expect(footer(page)).toContainText('Page 1/11');
  await expect(footer(page)).toContainText('10 of 103');

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(footer(page)).toContainText('Loading more...');

  await expect(orderRows(page)).toHaveCount(20);
  await expect(footer(page)).toContainText('Page 2/11');
});

test('edits an order in a modal over the list and shows its new status', async ({ page }) => {
  await page.goto('/');
  const firstOrder = orderRows(page).first();
  await expect(firstOrder).toContainText('Punjk Srenjk');
  await expect(firstOrder).toContainText('unpaid');

  await firstOrder.click();
  await expect(page).toHaveURL('/orders/1');
  await expect(page).toHaveTitle('Order #1 — Angular Example BP');
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(modal.getByRole('heading', { name: 'Order #1' })).toBeVisible();
  // The order list stays rendered behind the modal
  await expect(orderRows(page)).toHaveCount(10);

  await modal.getByRole('combobox', { name: 'Payment Status' }).click();
  await page.getByRole('option', { name: 'paid', exact: true }).click();
  // Until its panel has closed, the select handles the keyboard
  await expect(page.getByRole('listbox')).toBeHidden();
  const address = modal.getByRole('textbox', { name: 'Shipping Address' });
  await address.fill('Ukraine, Kyiv, Khreshchatyk St, 1');
  await address.press('Enter');
  await expect(modal.getByRole('button', { name: 'Saving...' })).toBeDisabled();

  await expect(page).toHaveURL('/');
  await expect(modal).toBeHidden();
  await expect(orderRows(page).first()).not.toContainText('unpaid');

  await orderRows(page).first().click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Shipping Address' })).toHaveValue(
    'Ukraine, Kyiv, Khreshchatyk St, 1',
  );
});

test('requires a shipping address and renders the order list on direct route navigation', async ({ page }) => {
  await page.goto('/orders/2');
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(orderRows(page)).toHaveCount(10);

  const address = modal.getByRole('textbox', { name: 'Shipping Address' });
  await address.fill(' ');

  // Shown while still typing, not once the field is left
  await expect(address).toBeFocused();
  await expect(modal.getByText('Shipping address is required')).toBeVisible();
  await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('asks before discarding changes, however the order is left', async ({ page }) => {
  await page.goto('/');
  await orderRows(page).nth(2).click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('textbox', { name: 'Shipping Address' }).fill('Somewhere else');

  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Discard changes?' });
  await expect(dialog).toContainText('Changes will be lost. Are you sure you want to close this order?');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL('/orders/3');

  await page.goBack();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL('/orders/3');

  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  await dialog.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL('/');
  await expect(modal).toBeHidden();
  await expect(orderRows(page)).toHaveCount(10);
});

test('removes an order once confirmed', async ({ page }) => {
  await page.goto('/');
  await expect(orderRows(page).first()).toContainText('Punjk Srenjk');

  await orderRows(page).first().getByRole('button', { name: 'Delete order' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Remove order?' });
  await dialog.getByRole('button', { name: 'Remove' }).click();
  await expect(orderRows(page).first().getByRole('progressbar', { name: 'Removing order' })).toBeVisible();

  await expect(orderRows(page)).toHaveCount(9);
  await expect(orderRows(page).first()).toContainText('Chmykh Zhvykh');
  await expect(footer(page)).toContainText('9 of 102');
});

test('shows why an order failed to load, and closes back to the list from it', async ({ page }) => {
  await page.goto('/orders/999');
  const modal = page.getByRole('dialog');

  await expect(modal.getByRole('alert')).toContainText('Order loading failed with error');
  await expect(modal.getByRole('alert')).toContainText('Order "999" is not found (not-found)');
  await expect(orderRows(page)).toHaveCount(10);

  await modal.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(modal).toBeHidden();
  await expect(orderRows(page)).toHaveCount(10);
});
