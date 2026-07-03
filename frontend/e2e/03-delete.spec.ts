import { test, expect } from '@playwright/test';
import { registerViaUI, uploadAndGetPath } from './helpers';

// Scénario (c) : suppression d'un fichier avec confirmation.
test('suppression d’un fichier avec confirmation', async ({ page }) => {
  await registerViaUI(page);
  await uploadAndGetPath(page, 'todelete.txt', 'à supprimer');

  // La liste est sur la page "Mes fichiers"
  await page.goto('/files');
  await expect(page.getByTestId('history-row')).toHaveCount(1);

  // La confirmation est requise avant suppression
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('irréversible');
    void dialog.accept();
  });
  await page.getByTestId('delete-btn').click();

  await expect(page.getByTestId('history-row')).toHaveCount(0);
});
