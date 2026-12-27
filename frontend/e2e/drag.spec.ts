import { expect, test } from '@playwright/test';
import {
  boardCard,
  createCard,
  dragCard,
  openApp,
  readCardPlacement,
  topCardTitleAtOverlap,
} from './cards.ts';

test('moves a card by the pointer drag distance', async ({ page }) => {
  await openApp(page);

  await createCard(page, { title: 'Lisbon' });
  await createCard(page, { title: 'Porto' });

  const porto = boardCard(page, 'Porto');
  const before = await readCardPlacement(porto);

  await dragCard(page, porto, 300, 200);

  await expect(porto).toHaveCSS('left', `${before.left + 300}px`);
  await expect(porto).toHaveCSS('top', `${before.top + 200}px`);
});

test('brings an overlapping dropped card to the top', async ({ page }) => {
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
  const lisbonAfter = await readCardPlacement(lisbon);
  const portoAfter = await readCardPlacement(porto);
  expect(lisbonAfter.zIndex).toBeGreaterThan(portoAfter.zIndex);
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Lisbon');
});

test('cancels a drag on Escape without recording an Undo entry', async ({ page }) => {
  await openApp(page);

  await createCard(page, { title: 'Lisbon' });
  await createCard(page, { title: 'Porto' });

  const lisbon = boardCard(page, 'Lisbon');
  const porto = boardCard(page, 'Porto');
  const before = await readCardPlacement(lisbon);

  await dragCard(page, lisbon, 300, 200, { cancel: true });

  await expect(lisbon).toHaveCSS('left', `${before.left}px`);
  await expect(lisbon).toHaveCSS('top', `${before.top}px`);

  await page
    .getByRole('complementary', { name: 'Workspace actions' })
    .getByRole('button', { name: 'Undo' })
    .click();

  await expect(porto).toBeHidden();
  await expect(lisbon).toHaveCSS('left', `${before.left}px`);
  await expect(lisbon).toHaveCSS('top', `${before.top}px`);
});
