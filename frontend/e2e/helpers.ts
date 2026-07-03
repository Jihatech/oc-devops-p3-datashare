import { expect, type Page } from '@playwright/test';

/** Inscrit un nouvel utilisateur via l'UI et attend l'arrivée sur le tableau de bord. */
export async function registerViaUI(page: Page): Promise<string> {
  const email = `e2e_${Date.now()}_${Math.floor(Math.random() * 1e6)}@datashare.test`;
  await page.goto('/register');
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('password-input').fill('Password123');
  await page.getByTestId('confirm-input').fill('Password123');
  await page.getByTestId('submit').click();
  // Redirection vers la page d'upload
  await expect(page.getByRole('heading', { name: 'Ajouter un fichier' })).toBeVisible();
  return email;
}

/** Dépose un fichier et renvoie le chemin /d/:token du lien généré. */
export async function uploadAndGetPath(
  page: Page,
  filename: string,
  content: string,
  options: { expiryDays?: string; password?: string } = {},
): Promise<string> {
  await page.getByTestId('file-input').setInputFiles({
    name: filename,
    mimeType: 'text/plain',
    buffer: Buffer.from(content),
  });
  if (options.expiryDays) {
    await page.getByTestId('expiry-select').selectOption(options.expiryDays);
  }
  if (options.password) {
    await page.getByTestId('upload-password').fill(options.password);
  }
  await page.getByTestId('upload-submit').click();
  const link = await page.getByTestId('generated-link').innerText();
  expect(link).toContain('/d/');
  return new URL(link).pathname;
}
