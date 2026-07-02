import { test, expect } from '@playwright/test';
import { registerViaUI, uploadAndGetPath } from './helpers';

// Scénario (a) : inscription → upload → copie du lien → téléchargement anonyme.
test('inscription, upload puis téléchargement en session anonyme', async ({ page, browser }) => {
  await registerViaUI(page);

  const path = await uploadAndGetPath(page, 'rapport.txt', 'contenu du rapport', {
    expiryDays: '3',
  });

  // Nouvelle session, sans authentification (destinataire du lien)
  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(path);

  await expect(anonPage.getByTestId('file-name')).toHaveText('rapport.txt');

  const [download] = await Promise.all([
    anonPage.waitForEvent('download'),
    anonPage.getByTestId('download-btn').click(),
  ]);
  expect(download.suggestedFilename()).toBe('rapport.txt');

  await anon.close();
});
