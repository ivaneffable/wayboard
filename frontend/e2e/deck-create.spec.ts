import { expect, test } from '@playwright/test';
import { boardCard, createCard, openApp, topCardTitleAtOverlap } from './cards.ts';

test('creates the first card from the empty board at (40, 40)', async ({ page }) => {
  await openApp(page);

  const board = page.getByRole('region', { name: 'Board' });
  await expect(board.getByRole('heading', { name: 'Your board is open' })).toBeVisible();
  await expect(board.getByRole('button', { name: 'Add your first card' })).toBeVisible();

  await createCard(page, { title: 'Lisbon' });

  const lisbon = boardCard(page, 'Lisbon');
  await expect(lisbon).toBeVisible();
  await expect(lisbon).toHaveCSS('left', '40px');
  await expect(lisbon).toHaveCSS('top', '40px');
});

test('stacks subsequent cards created from New card as a deck', async ({ page }) => {
  await openApp(page);

  await createCard(page, { title: 'Lisbon' });
  const toolbar = page.getByRole('complementary', { name: 'Workspace actions' });
  await expect(toolbar.getByRole('button', { name: 'New card' })).toBeVisible();

  await createCard(page, { title: 'Porto' });

  const lisbon = boardCard(page, 'Lisbon');
  const porto = boardCard(page, 'Porto');
  await expect(porto).toHaveCSS('left', '40px');
  await expect(porto).toHaveCSS('top', '90px');
  expect(await topCardTitleAtOverlap(page, lisbon, porto)).toBe('Porto');

  await createCard(page, { title: 'Sintra' });

  const sintra = boardCard(page, 'Sintra');
  await expect(sintra).toHaveCSS('left', '40px');
  await expect(sintra).toHaveCSS('top', '140px');
  expect(await topCardTitleAtOverlap(page, porto, sintra)).toBe('Sintra');
});
