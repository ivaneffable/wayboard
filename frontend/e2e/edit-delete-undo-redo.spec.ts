import { expect, test } from '@playwright/test';
import {
  boardCard,
  createCard,
  dragCard,
  openApp,
  readCardPlacement,
  topCardTitleAtOverlap,
} from './cards.ts';

test('edits a card title from the Edit dialog', async ({ page }) => {
  await openApp(page);
  await createCard(page, { title: 'Lisbon' });

  await boardCard(page, 'Lisbon').getByRole('button', { name: 'Edit Lisbon' }).click();

  const dialog = page.getByRole('dialog', { name: 'Edit card' });
  await dialog.waitFor();
  await dialog.getByLabel('Title').fill('Lisbon Old Town');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await dialog.waitFor({ state: 'hidden' });

  await expect(boardCard(page, 'Lisbon Old Town')).toBeVisible();
  await expect(boardCard(page, 'Lisbon')).toBeHidden();
});

test('deletes a card and supports Undo and Redo buttons', async ({ page }) => {
  await openApp(page);
  await createCard(page, { title: 'Lisbon' });

  const lisbon = boardCard(page, 'Lisbon');
  const toolbar = page.getByRole('complementary', { name: 'Workspace actions' });

  await lisbon.getByRole('button', { name: 'Delete Lisbon' }).click();
  await expect(lisbon).toBeHidden();

  await toolbar.getByRole('button', { name: 'Undo' }).click();
  await expect(lisbon).toBeVisible();

  await toolbar.getByRole('button', { name: 'Redo' }).click();
  await expect(lisbon).toBeHidden();
});

test('undoes and redoes a drag with position and stacking via keyboard', async ({ page }) => {
  await openApp(page);
  await createCard(page, { title: 'Lisbon' });
  await createCard(page, { title: 'Porto' });

  const lisbon = boardCard(page, 'Lisbon');
  const porto = boardCard(page, 'Porto');

  const lisbonBefore = await readCardPlacement(lisbon);
  const portoBefore = await readCardPlacement(porto);
  expect(lisbonBefore.zIndex).toBeLessThan(portoBefore.zIndex);
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Porto');

  await dragCard(page, lisbon, 0, 20);

  await expect(lisbon).toHaveCSS('top', `${lisbonBefore.top + 20}px`);
  const lisbonDropped = await readCardPlacement(lisbon);
  expect(lisbonDropped.zIndex).toBeGreaterThan(portoBefore.zIndex);
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Lisbon');

  await page.keyboard.press('ControlOrMeta+z');

  await expect(lisbon).toHaveCSS('left', `${lisbonBefore.left}px`);
  await expect(lisbon).toHaveCSS('top', `${lisbonBefore.top}px`);
  const lisbonUndone = await readCardPlacement(lisbon);
  expect(lisbonUndone.zIndex).toBe(lisbonBefore.zIndex);
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Porto');

  await page.keyboard.press('ControlOrMeta+Shift+z');

  await expect(lisbon).toHaveCSS('left', `${lisbonDropped.left}px`);
  await expect(lisbon).toHaveCSS('top', `${lisbonDropped.top}px`);
  const lisbonRedone = await readCardPlacement(lisbon);
  expect(lisbonRedone.zIndex).toBe(lisbonDropped.zIndex);
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Lisbon');
});
