import { expect, test } from '@playwright/test';
import { createCard, openApp } from './cards.ts';

test('hides New card on the empty Itinerary and returns with Go to Board', async ({ page }) => {
  await openApp(page);

  const switcher = page.getByRole('navigation', { name: 'Workspace view' });
  const boardButton = switcher.getByRole('button', { name: 'Board' });
  const itineraryButton = switcher.getByRole('button', { name: 'Itinerary' });
  const toolbar = page.getByRole('complementary', { name: 'Workspace actions' });

  await expect(boardButton).toHaveAttribute('aria-pressed', 'true');
  await expect(itineraryButton).toHaveAttribute('aria-pressed', 'false');

  await itineraryButton.click();

  const itinerary = page.getByRole('region', { name: 'Itinerary' });
  await expect(itinerary).toBeVisible();
  await expect(itinerary.getByRole('heading', { name: 'No stops scheduled yet' })).toBeVisible();
  await expect(itineraryButton).toHaveAttribute('aria-pressed', 'true');
  await expect(boardButton).toHaveAttribute('aria-pressed', 'false');
  await expect(toolbar.getByRole('button', { name: 'New card' })).toHaveCount(0);

  await itinerary.getByRole('button', { name: 'Go to Board' }).click();

  await expect(page.getByRole('region', { name: 'Board' })).toBeVisible();
  await expect(boardButton).toHaveAttribute('aria-pressed', 'true');
  await expect(itineraryButton).toHaveAttribute('aria-pressed', 'false');
});

test('groups cards by day and keeps Edit and Delete available on the Itinerary', async ({
  page,
}) => {
  await openApp(page);

  await createCard(page, { title: 'Belém Tower', day: 2 });
  await createCard(page, { title: 'Packing List' });
  await createCard(page, { title: 'Alfama Walk', day: 1 });

  const switcher = page.getByRole('navigation', { name: 'Workspace view' });
  await switcher.getByRole('button', { name: 'Itinerary' }).click();

  const itinerary = page.getByRole('region', { name: 'Itinerary' });
  await expect(itinerary).toBeVisible();
  await expect(switcher.getByRole('button', { name: 'Itinerary' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(switcher.getByRole('button', { name: 'Board' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await expect(itinerary.getByRole('heading', { level: 2 })).toHaveText([
    'Unscheduled',
    'Day 1',
    'Day 2',
  ]);

  const dayLists = itinerary.getByRole('list');
  await expect(dayLists).toHaveCount(3);
  await expect(dayLists.nth(0).getByRole('heading', { level: 3 })).toHaveText(['Packing List']);
  await expect(dayLists.nth(1).getByRole('heading', { level: 3 })).toHaveText(['Alfama Walk']);
  await expect(dayLists.nth(2).getByRole('heading', { level: 3 })).toHaveText(['Belém Tower']);

  for (const title of ['Packing List', 'Alfama Walk', 'Belém Tower']) {
    await expect(itinerary.getByRole('button', { name: `Edit ${title}` })).toBeVisible();
    await expect(itinerary.getByRole('button', { name: `Delete ${title}` })).toBeVisible();
  }
});
