import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Web put glavnog toka: kuhinja → recept → plan → kupovina → „Poništi“.
 * Donji sheet-ovi na webu ispadaju ispod viewporta, pa se dugmad na njima
 * pritiskaju DOM klikom. Kamera i obaveštenja nisu u testu: samo native.
 *
 * Pokreće se bez Supabase podešavanja (EXPO_NO_DOTENV=1), da ne dira pravi server.
 */

async function seedHousehold(page: Page) {
  const seeded = await page.evaluate(async () => {
    const db = (globalThis as { __pkkSqlite?: { runAsync: (...args: unknown[]) => Promise<void> } })
      .__pkkSqlite;
    if (!db) return false;
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO household_state (
        id, household_id, member_id, display_name, join_token, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        'current',
        '11111111-1111-4111-8111-111111111111',
        '22222222-2222-4222-8222-222222222222',
        'Marko',
        '33333333-3333-4333-8333-333333333333',
        now,
        now,
      ]
    );
    return true;
  });
  expect(seeded).toBe(true);
}

async function tab(page: Page, name: string) {
  await page.getByRole('tab', { name }).last().click();
}

/** Dugme na sheet-u koji je na webu ispod vidljivog dela. */
async function press(locator: Locator) {
  await locator.evaluate((el: HTMLElement) => el.click());
}

async function chooseGrams(page: Page) {
  await page.getByRole('button', { name: /^Jedinica/ }).last().click();
  await press(page.getByRole('button', { name: 'g', exact: true }));
  await expect(page.getByRole('button', { name: 'Jedinica: g', exact: true }).last()).toBeVisible();
}

test('glavni tok od kuhinje do kupovine', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Ko kuva ovde?')).toBeVisible({ timeout: 180_000 });
  await page.getByLabel('Ime').fill('Marko');
  await page.getByRole('button', { name: 'Nastavi' }).click();
  await expect(page.getByText('Aplikacija nije podešena')).toBeVisible();

  await seedHousehold(page);
  await page.reload();
  await expect(page.getByText('Nedelja je prazna')).toBeVisible();

  // Četiri taba, bez „Fali“ i „Više“.
  await expect(page.getByRole('tab')).toHaveCount(4);

  // Kuhinja: 200 g pirinča, u grupi „Imam“.
  await tab(page, 'Kuhinja');
  await page.getByRole('button', { name: 'Dodaj namirnicu', exact: true }).click();
  await page.getByLabel('Naziv sastojka').fill('Pirinač');
  await page.getByLabel('Količina').fill('200');
  await chooseGrams(page);
  await page.getByRole('button', { name: 'Sačuvaj' }).click();
  await expect(page.getByText('Imam · 1')).toBeVisible();
  await expect(page.getByText('200 g')).toBeVisible();

  await page.getByPlaceholder('Traži namirnicu').fill('burek');
  await expect(page.getByText('Nema namirnice za ovu pretragu')).toBeVisible();
  await page.getByPlaceholder('Traži namirnicu').fill('');

  // Recept: 500 g pirinča.
  await tab(page, 'Recepti');
  await page.getByRole('button', { name: 'Novi recept' }).click();
  await press(page.getByRole('button', { name: /Upiši ručno/ }));
  await page.getByLabel('Naziv recepta').fill('Rizoto');
  await page.getByText('Dodaj naziv', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Naziv', exact: true }).evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(el, 'Pirinač');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await press(page.getByRole('button', { name: 'Sačuvaj', exact: true }));
  await expect(page.getByText('Dodaj naziv', { exact: true })).toBeHidden();
  await page.getByLabel('Količina').last().fill('500');
  await chooseGrams(page);
  await page.getByLabel('Koraci pripreme').fill('Prokuvaj pirinač.');
  await page.getByRole('button', { name: 'Sačuvaj recept' }).click();
  // Sačekaj ekran recepta: tek tada su i sastojci u bazi.
  await expect(page.getByText('Imaš 0 od 1 sastojaka')).toBeVisible();
  await expect(page.getByText('fali 300 g')).toBeVisible();

  // Plan: prazno polje za ručak, recept jednim dodirom.
  await page.goto('/');
  await page.getByRole('button', { name: /^Dodaj ručak/ }).first().click();
  await press(page.getByRole('button', { name: /Rizoto/ }).last());
  await expect(page.getByText(/Dodato: Rizoto/)).toBeVisible();
  await expect(page.getByText('Fali 1').last()).toBeVisible();

  // Kupovina: fali 300 g, lista zaokružuje na pakovanje od 1 kg.
  await tab(page, 'Kupovina');
  await expect(page.getByText(/Za plan fali 1 stvar/)).toBeVisible();
  await expect(page.getByText(/treba 300 g/).last()).toBeVisible();
  await page.getByRole('button', { name: 'Dodaj na listu' }).click();
  await expect(page.getByText(/Za plan fali/)).toBeHidden();
  await expect(page.getByText('1 kg').last()).toBeVisible();
  await expect(page.getByText('Testenine i žitarice').last()).toBeVisible();

  // Završi kupovinu pa poništi.
  await page.getByRole('checkbox', { name: 'Pirinač' }).last().click();
  await page.getByRole('button', { name: 'Završi kupovinu (1)' }).click();
  await expect(page.getByText('1 stavka u kuhinji')).toBeVisible();
  await page.getByRole('button', { name: 'Poništi' }).click();
  await expect(page.getByRole('checkbox', { name: 'Pirinač' }).last()).toBeVisible();

  // Ponovo, ovog puta zaista: kuhinja ima 1,2 kg, obroku ništa ne fali.
  await page.getByRole('checkbox', { name: 'Pirinač' }).last().click();
  await page.getByRole('button', { name: 'Završi kupovinu (1)' }).click();
  await tab(page, 'Plan');
  await expect(page.getByText('Sve imaš').last()).toBeVisible();

  // Skuvano u jednom prozoru.
  await page.getByRole('button', { name: 'Označi Rizoto kao skuvano' }).click();
  await expect(page.getByText('u kuhinji 1,2 kg').or(page.getByText(/^u kuhinji /))).toBeAttached();
  await press(page.getByRole('button', { name: 'Potvrdi', exact: true }));
  await expect(page.getByText('Skuvano: Rizoto').last()).toBeVisible();
  await expect(page.getByText('Ručak · skuvano')).toBeVisible();
});
