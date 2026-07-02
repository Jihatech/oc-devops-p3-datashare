import { test, expect } from '@playwright/test';
import { registerViaUI, uploadAndGetPath } from './helpers';

// Scénario (b) : fichier protégé — mauvais mot de passe refusé puis bon mot de passe accepté.
test('téléchargement protégé par mot de passe', async ({ page, browser }) => {
  await registerViaUI(page);

  const path = await uploadAndGetPath(page, 'secret.txt', 'donnée confidentielle', {
    password: 'motdepasse',
  });

  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(path);

  // Mauvais mot de passe → refus
  await anonPage.getByTestId('download-password').fill('mauvais');
  await anonPage.getByTestId('download-btn').click();
  await expect(anonPage.getByRole('alert')).toContainText('Mot de passe incorrect');

  // Bon mot de passe → téléchargement
  await anonPage.getByTestId('download-password').fill('motdepasse');
  const [download] = await Promise.all([
    anonPage.waitForEvent('download'),
    anonPage.getByTestId('download-btn').click(),
  ]);
  expect(download.suggestedFilename()).toBe('secret.txt');

  await anon.close();
});
