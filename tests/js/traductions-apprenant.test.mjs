import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bilan } from '../../scripts/i18n/phrases-apprenant.mjs';

/**
 * L'interface de l'apprenant s'affiche dans sa langue maternelle (francais ou
 * anglais) ou dans la langue qu'il apprend. Une phrase sans traduction
 * resterait dans une autre langue au milieu de l'ecran : chaque phrase des
 * ecrans de l'apprenant a sa traduction dans les cinq langues, avec les memes
 * {variables}.
 */
const resultat = bilan();

test('les ecrans de l apprenant ont des phrases a traduire', () => {
    assert.ok(resultat.total > 500, `seulement ${resultat.total} phrases trouvees`);
});

for (const [langue, { manquantes, variablesFausses }] of Object.entries(resultat.langues)) {
    test(`chaque phrase de l apprenant est traduite en ${langue}`, () => {
        assert.deepEqual(manquantes.slice(0, 20), [], `${manquantes.length} phrases sans traduction en ${langue}`);
    });

    test(`les traductions en ${langue} gardent les memes variables`, () => {
        assert.deepEqual(variablesFausses.slice(0, 20), []);
    });
}
