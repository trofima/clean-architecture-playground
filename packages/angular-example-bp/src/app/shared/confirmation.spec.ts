import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { Confirmation, type ConfirmationRequest } from './confirmation';

@Component({ template: '' })
class Host {}

describe('Confirmation', () => {
  const request: ConfirmationRequest = {
    title: 'Remove order?',
    message: 'Are you sure you want to remove this order?',
    confirmLabel: 'Remove',
    tone: 'danger',
  };

  const setUp = async () => {
    const fixture = TestBed.createComponent(Host);
    const answer = TestBed.inject(Confirmation).ask(request);
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatDialogHarness);
    return { answer, dialog };
  };

  it('asks in an alert dialog', async () => {
    const { dialog } = await setUp();

    expect(await dialog.getRole()).toBe('alertdialog');
    expect(await dialog.getTitleText()).toBe('Remove order?');
    expect(await dialog.getContentText()).toBe('Are you sure you want to remove this order?');
    expect(await dialog.getActionsText()).toBe('Cancel Remove');
  });

  it('answers yes when confirmed', async () => {
    const { answer, dialog } = await setUp();

    await (await dialog.getHarness(MatButtonHarness.with({ text: 'Remove' }))).click();

    expect(await answer).toBe(true);
  });

  it('answers no when cancelled', async () => {
    const { answer, dialog } = await setUp();

    await (await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();

    expect(await answer).toBe(false);
  });

  it('answers no when dismissed', async () => {
    const { answer, dialog } = await setUp();

    await dialog.close();

    expect(await answer).toBe(false);
  });
});
