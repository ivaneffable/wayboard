import type { Locator, Page } from '@playwright/test';

export type CardPlacement = {
  left: number;
  top: number;
  zIndex: number;
};

export type CreateCardOptions = {
  title: string;
  day?: number;
};

export type DragCardOptions = {
  steps?: number;
  cancel?: boolean;
};

export async function openApp(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('region', { name: 'Board' }).waitFor();
}

export async function createCard(page: Page, { title, day }: CreateCardOptions): Promise<void> {
  const emptyCta = page.getByRole('button', { name: 'Add your first card' });
  if (await emptyCta.isVisible()) {
    await emptyCta.click();
  } else {
    await page
      .getByRole('complementary', { name: 'Workspace actions' })
      .getByRole('button', { name: 'New card' })
      .click();
  }

  const dialog = page.getByRole('dialog', { name: 'New card' });
  await dialog.waitFor();
  await dialog.getByLabel('Title').fill(title);

  if (day !== undefined) {
    if (!Number.isInteger(day) || day < 1) {
      throw new Error(`Card day must be a positive integer, got ${day}`);
    }
    const nextDay = dialog.getByRole('button', { name: 'Next day' });
    for (let step = 0; step < day; step += 1) {
      await nextDay.click();
    }
  }

  await dialog.getByRole('button', { name: 'Create card' }).click();
  await dialog.waitFor({ state: 'hidden' });
}

export function boardCard(page: Page, title: string): Locator {
  return page
    .getByRole('region', { name: 'Board' })
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

export async function readCardPlacement(card: Locator): Promise<CardPlacement> {
  return card.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      left: Number.parseFloat(style.left),
      top: Number.parseFloat(style.top),
      zIndex: Number(style.zIndex),
    };
  });
}

export async function dragCard(
  page: Page,
  card: Locator,
  dx: number,
  dy: number,
  { steps = 10, cancel = false }: DragCardOptions = {},
): Promise<void> {
  const handle = card.getByRole('heading');
  const box = await handle.boundingBox();
  if (box === null) {
    throw new Error('Card heading is not visible for dragging');
  }

  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps });
  if (cancel) {
    await page.keyboard.press('Escape');
  }
  await page.mouse.up();
}

export async function topCardTitleAtOverlap(
  page: Page,
  first: Locator,
  second: Locator,
): Promise<string | null> {
  const firstBox = await first.boundingBox();
  const secondBox = await second.boundingBox();
  if (firstBox === null || secondBox === null) {
    throw new Error('Cannot compute overlap for a hidden card');
  }

  const left = Math.max(firstBox.x, secondBox.x);
  const right = Math.min(firstBox.x + firstBox.width, secondBox.x + secondBox.width);
  const top = Math.max(firstBox.y, secondBox.y);
  const bottom = Math.min(firstBox.y + firstBox.height, secondBox.y + secondBox.height);

  if (left >= right || top >= bottom) {
    throw new Error('Cards do not overlap');
  }

  const pointX = (left + right) / 2;
  const pointY = (top + bottom) / 2;

  return page.evaluate(
    ({ x, y }) => {
      const hit = document.elementFromPoint(x, y);
      const item = hit?.closest('li');
      return item?.querySelector('h2')?.textContent?.trim() ?? null;
    },
    { x: pointX, y: pointY },
  );
}
