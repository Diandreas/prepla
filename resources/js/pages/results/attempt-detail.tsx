import ExerciseResult from '@/pages/exercise/result';
import type { ExerciseAttempt } from '@/types';

interface Props {
    attempt: ExerciseAttempt;
    correctionEnseignant?: React.ComponentProps<typeof ExerciseResult>['correctionEnseignant'];
}

/**
 * Une tentative relue depuis l'historique : le même écran que la fin d'un
 * exercice (score, bande de chiffres, « Comprendre tes réponses »), en
 * français, avec un retour vers « Mes tentatives » et « S'entraîner » en bas.
 */
export default function AttemptDetail({ attempt, correctionEnseignant = null }: Props) {
    return <ExerciseResult attempt={attempt} correctionEnseignant={correctionEnseignant} historique={{ retour: route('results.attempts') }} />;
}
