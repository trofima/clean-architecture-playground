import { assert } from 'vitest';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { AngularNotifier } from './notifier';

@Component({ template: '' })
class Host {}

suite('angular notifier', () => {
  test('show a notification in a snack bar', async () => {
    const { notifier, overlays } = setUp();

    await notifier.notify({ type: 'error', message: 'Order "5" not found' });

    const snackBar = await overlays.getHarness(MatSnackBarHarness);
    assert.strictEqual(await snackBar.getMessage(), 'Order "5" not found');
    assert.strictEqual(await snackBar.getActionDescription(), 'Dismiss');
  });
});

const setUp = () => {
  TestBed.configureTestingModule({
    providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
  });
  const fixture = TestBed.createComponent(Host);
  return {
    notifier: TestBed.inject(AngularNotifier),
    overlays: TestbedHarnessEnvironment.documentRootLoader(fixture),
  };
};
