import { assert } from 'vitest';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { AngularNotifier, LOAD_CONFIRMATION_DIALOG } from './notifier';

@Component({ template: '' })
class Host {}

suite('angular notifier', () => {
  test('show a notification in a snack bar', async () => {
    const { notifier, overlays } = setUp();

    await notifier.showNotification({ type: 'error', message: 'Order "5" not found' });

    const snackBar = await overlays.getHarness(MatSnackBarHarness);
    assert.strictEqual(await snackBar.getMessage(), 'Order "5" not found');
    assert.strictEqual(await snackBar.getActionDescription(), 'Dismiss');
  });

  test('ask to confirm in an alert dialog', async () => {
    const { notifier, overlays } = setUp();

    void notifier.confirm('Are you sure you want to remove this order?', { type: 'danger' });

    const dialog = await overlays.getHarness(MatDialogHarness);
    assert.strictEqual(await dialog.getRole(), 'alertdialog');
    assert.strictEqual(await dialog.getTitleText(), 'Are you sure you want to remove this order?');
    assert.strictEqual(await dialog.getActionsText(), 'Cancel Confirm');
  });

  test('mark the confirmation of a dangerous action', async () => {
    const { notifier, overlays } = setUp();

    void notifier.confirm('Are you sure you want to remove this order?', { type: 'danger' });
    const danger = await (await confirmButton(overlays)).host();
    assert.isTrue(await danger.hasClass('danger'));
    await (await confirmButton(overlays)).click();

    void notifier.confirm('Changes will be lost. Are you sure you want to close this order?', { type: 'warning' });
    assert.isFalse(await (await (await confirmButton(overlays)).host()).hasClass('danger'));
  });

  test('answer yes when confirmed', async () => {
    const { notifier, overlays } = setUp();

    const answer = notifier.confirm('Are you sure?', { type: 'warning' });
    await (await confirmButton(overlays)).click();

    assert.isTrue(await answer);
  });

  test('answer no when cancelled or dismissed', async () => {
    const { notifier, overlays } = setUp();

    const cancelled = notifier.confirm('Are you sure?', { type: 'warning' });
    await (await (await overlays.getHarness(MatDialogHarness)).getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();
    assert.isFalse(await cancelled);

    const dismissed = notifier.confirm('Are you sure?', { type: 'warning' });
    await (await overlays.getHarness(MatDialogHarness)).close();
    assert.isFalse(await dismissed);
  });

  test('answer no and tell why, when the dialog cannot be loaded', async () => {
    const { notifier, overlays } = setUp({
      loadConfirmationDialog: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
    });

    assert.isFalse(await notifier.confirm('Are you sure?', { type: 'warning' }));

    assert.isFalse(await overlays.hasHarness(MatDialogHarness));
    assert.strictEqual(
      await (await overlays.getHarness(MatSnackBarHarness)).getMessage(),
      'Failed to fetch dynamically imported module',
    );
  });
});

const setUp = ({ loadConfirmationDialog }: { loadConfirmationDialog?: () => Promise<never> } = {}) => {
  TestBed.configureTestingModule({
    providers: [
      { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      loadConfirmationDialog ? [{ provide: LOAD_CONFIRMATION_DIALOG, useValue: loadConfirmationDialog }] : [],
    ],
  });
  const fixture = TestBed.createComponent(Host);
  return {
    notifier: TestBed.inject(AngularNotifier),
    overlays: TestbedHarnessEnvironment.documentRootLoader(fixture),
  };
};

const confirmButton = async (overlays: ReturnType<typeof setUp>['overlays']) =>
  (await overlays.getHarness(MatDialogHarness)).getHarness(MatButtonHarness.with({ text: 'Confirm' }));
