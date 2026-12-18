import { useEffect } from 'react';
import { Link } from 'react-router';
import { fightEditorTexts } from '../../../i18n/kozak';
import { Title } from '../../components/Screen';
import { MemoryWarning } from '../../components/notices';
import { kozakPaths } from '../paths';
import { KozakScreen } from '../parts';
import { useFightPlan } from './FightPlan';
import { draftTotals, PlanEditor } from './PlanEditor';

/**
 * §6.2, §6.6, §11: the editor of a fight, resesign/Main.dc.html: the kind of the fight, then the grid
 * of exercises and rounds or the count of every exercise across the whole width, and a bar under it
 * that keeps the sums of the fight in view with «Готово», which leads back to the briefing. The fight
 * is kept however the player leaves: by «Готово», by a section of the game or by the back of the browser.
 */
export function FightEditor() {
  const { draft, setDraft, catalog, custom, customError, reloadCustom, keep } = useFightPlan();

  useEffect(() => keep, [keep]);

  return (
    <KozakScreen title={fightEditorTexts.title} className="k-editor">
      <header className="k-head">
        <Title className="k-title">{fightEditorTexts.title}</Title>
        <p className="k-lead">{draft.mode === 'fight' ? fightEditorTexts.lead : fightEditorTexts.leadTally}</p>
      </header>
      <MemoryWarning />
      {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
      <PlanEditor draft={draft} onChange={setDraft} catalog={catalog} custom={custom} reloadCustom={reloadCustom} />
      <div className="k-editor__bar">
        <p className="k-editor__totals">{draftTotals(draft)}</p>
        <Link className="k-button k-button--primary k-editor__done" to={kozakPaths.fight}>
          {fightEditorTexts.done}
        </Link>
      </div>
    </KozakScreen>
  );
}
