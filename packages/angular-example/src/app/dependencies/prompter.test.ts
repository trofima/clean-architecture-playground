import { expect } from 'vitest';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { AngularPrompter, LOAD_CONFIRMATION_DIALOG } from './prompter';

@Component({ template: '' })
class Host {}

suite('angular prompter', () => {
  test('ask to confirm in an alert dialog', async () => {
    const { prompter, overlays } = setUp();

    void prompter.confirm('Are you sure you want to remove this order?', { type: 'danger' });

    const dialog = await overlays.getHarness(MatDialogHarness);
    expect(await dialog.getRole()).toBe('alertdialog');
    expect(await dialog.getTitleText()).toBe('Are you sure you want to remove this order?');
    expect(await dialog.getActionsText()).toBe('Cancel Confirm');
  });
  
  (['danger', 'warning'] as const).forEach((type) => {
    test(`pass the requested severity to the dialog (${type})`, async () => {
      const { prompter, overlays } = setUp();
      const dialogs = TestBed.inject(MatDialog);

      const answer = prompter.confirm('Are you sure?', { type });
      const dialog = await overlays.getHarness(MatDialogHarness);
      const data = dialogs.openDialogs[0]!.componentRef!.injector.get(MAT_DIALOG_DATA);
      
      expect(data).toEqual({ message: 'Are you sure?', type });
      await dialog.close();
      await answer;
    });
  });

  test('answer yes when confirmed', async () => {
    const { prompter, overlays } = setUp();

    const answer = prompter.confirm('Are you sure?', { type: 'warning' });
    await (await confirmButton(overlays)).click();

    expect(await answer).toBe(true);
  });

  test('answer no when cancelled or dismissed', async () => {
    const { prompter, overlays } = setUp();

    const cancelled = prompter.confirm('Are you sure?', { type: 'warning' });
    await (await (await overlays.getHarness(MatDialogHarness)).getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();
    expect(await cancelled).toBe(false);

    const dismissed = prompter.confirm('Are you sure?', { type: 'warning' });
    await (await overlays.getHarness(MatDialogHarness)).close();
    expect(await dismissed).toBe(false);
  });

  test('answer no and tell why, when the dialog cannot be loaded', async () => {
    const { prompter, overlays } = setUp({
      loadConfirmationDialog: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
    });

    expect(await prompter.confirm('Are you sure?', { type: 'warning' })).toBe(false);

    expect(await overlays.hasHarness(MatDialogHarness)).toBe(false);
    expect(await (await overlays.getHarness(MatSnackBarHarness)).getMessage()).toBe('Failed to fetch dynamically imported module');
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
    prompter: TestBed.inject(AngularPrompter),
    overlays: TestbedHarnessEnvironment.documentRootLoader(fixture),
  };
};

const confirmButton = async (overlays: ReturnType<typeof setUp>['overlays']) =>
  (await overlays.getHarness(MatDialogHarness)).getHarness(MatButtonHarness.with({ text: 'Confirm' }));
