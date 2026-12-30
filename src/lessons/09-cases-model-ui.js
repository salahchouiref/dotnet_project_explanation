import { code, defense, h, list, p, steps, table, tip, ui, warning } from './blocks.js';

const step = 'S11 · Cases and model';

export const caseViews = {
  id: 'case-views', step, title: 'The cases and the exit guard', minutes: 10,
  goal: 'Explain how a decision goes from a button to the two databases, and how a guard protects a text.',
  blocks: [
    p('S05 gave the API the cases, the notes and the decisions. S11 gives them a screen. The backend did not change.'),
    table(['Address', 'View', 'Content'],
      ['`/cases?status=Open`', 'Cases', 'The list, open or closed'],
      ['`/cases/:id`', 'One case', 'The transactions with the buttons **Fraud** and **Legit**, the notes, the conclusion']),
    h('One service, three actions'),
    code(ui('src/app/core/services/case.service.ts'), { start: 'export class CaseService', title: 'CaseService', notes: [
      ['casesSubject = new', 'The list. `null` means: not loaded yet.'],
      ['caseSubject = new', 'The case that is open on the screen.'],
      ["this.send(id, 'notes'", 'The service adds the name of the analyst. The page only gives the text.'],
      ["this.send(id, 'decisions'", 'Fraud or legit. The API saves it in PostgreSQL **and** on the transaction in Neo4j.'],
      ['private send(', 'The same code for the three actions.'],
      ['this.caseSubject.next(updated)', 'The API returns the **whole** case after each action. One `next`, and all the page is up to date: no second request.'],
      ['subject.next(null)', 'Forget the old case, so it is never shown by mistake.']
    ] }),
    h('A guard for the exit'),
    p('`analystGuard` and `accountGuard` control the **entrance** of a page. `unsavedGuard` controls the **exit**.'),
    code(ui('src/app/core/guards/unsaved.guard.ts'), { title: 'unsavedGuard', notes: [
      ['interface HasUnsavedText', 'A contract, as in C#: a page that uses this guard must have this method.'],
      ['CanDeactivateFn<HasUnsavedText>', 'Angular gives the open page to the guard, as `view`.'],
      ['!view.hasUnsavedText()', 'Nothing to lose: `true`, the page closes. Otherwise `confirm` asks, and its answer decides.']
    ] }),
    warning('The guard only works inside the application: links, menu, Back button. It does not run when the browser tab is closed.'),
    h('The page of a case'),
    code(ui('src/app/views/case/case.ts'), { start: 'export class CasePage', title: 'CasePage', notes: [
      ['viewChildren(TextForm)', 'The two forms of the page: the note and the conclusion.'],
      ['switchMap((id)', 'Another id in the address: cancel the old request and load the new case.'],
      ['hasUnsavedText(): boolean', 'The question of the guard: is there a text in one of the two forms?'],
      ['() => this.noteForm().clear()', 'The text is erased **only** when it is saved. After an error, the analyst does not write it again.'],
      ['if (this.noteForm().hasText())', 'The closing removes the forms. A note that is not saved would be lost, so we refuse.'],
      ['this.saving.set(true)', 'The buttons are disabled during the request, so a double click does not send two decisions.'],
      ['finalize(', 'Success or error: the buttons work again.']
    ] }),
    h('The newest decision counts'),
    code(ui('src/app/views/case/case-alerts/case-alerts.ts'), { start: 'export class CaseAlerts', title: 'CaseAlerts', notes: [
      ['output<Answer>()', 'This component does not call the API. It tells its parent which button was clicked.'],
      ['.decisions.filter(', 'All the decisions for this transaction.'],
      ['b.id - a.id', 'The largest id first, so `[0]` is the newest decision. The old ones stay in the database as history.']
    ] }),
    tip('`TextForm` is one small component used **twice**: for the note and for the conclusion. Same rules, same style, no copied code.'),
    h('Follow a click on "Fraud"'),
    steps(
      ['`CaseAlerts`', 'Sends the transaction and the answer to its parent.'],
      ['`CasePage`', 'Disables the buttons and calls the service.'],
      ['`CaseService`', 'Adds the name of the analyst: `POST /api/cases/1/decisions`.'],
      ['`CasesController`', 'Saves the decision in PostgreSQL, then the label in Neo4j, and returns the case.'],
      ['`case$`', 'Receives the new case. The page shows "Fraud by sara".']),
    defense('"Each answer of the analyst is a label for the next training. The analyst does not only close a file: they teach the model."')
  ],
  questions: [
    ['What is the difference between canActivate and canDeactivate?', 'canActivate runs before a page opens. canDeactivate runs before it closes, for example to protect a text that is not saved.'],
    ['How does the guard know that there is a text?', 'It does not know the page. It calls hasUnsavedText(), the only method of the interface. So the same guard works for any page that has this method.'],
    ['Why does the API return the whole case after each action?', 'The page needs one next() to be up to date. There is no second request, and the screen always shows what is really saved.'],
    ['How do you correct a wrong decision?', 'Click the other button. A new decision is added and the newest one counts. The old one stays as history, which is important for an audit.'],
    ['Can a closed case be opened again?', 'No. The API answers 409 for any change on a closed case, and the page hides the buttons.']
  ]
};

export const modelView = {
  id: 'model-view', step, title: 'The model page', minutes: 8,
  goal: 'Show the results of the model, and what the graph brings.',
  blocks: [
    p('The page `/model` shows the active model, its history, and three buttons.'),
    table(['Button', 'What it does'],
      ['Train a new model', 'Learns from the history and the decisions. Active only if it is good enough'],
      ['Score all the transactions', 'New scores with the active model. The automatic training does it alone, a training by hand does not'],
      ['Compare with and without the graph', 'Trains two models and saves nothing']),
    h('A long task'),
    p('Each task takes about 30 seconds to one minute. The analyst must be able to visit another page during this time.'),
    code(ui('src/app/core/services/model.service.ts'), { start: 'export class ModelService', title: 'ModelService', notes: [
      ['workSubject = new', 'The task in progress, or `null`. It is **in the service**, because a service lives as long as the application. In the page, it would be lost when the page closes.'],
      ["this.run<ModelVersion>('train'", 'Starts the training.'],
      ['switchMap((model) => this.load()', 'After the training, loads the list again: the old model may not be active any more. `map` still gives the new model to the page.'],
      ['this.comparisonSubject.next(models)', 'Two models: without the graph, then with it.'],
      ['this.workSubject.next(work)', 'The three buttons are disabled, and the page announces the task.'],
      ['finalize(', 'Success or error: the buttons work again.']
    ] }),
    h('The page'),
    code(ui('src/app/views/model/model.ts'), { start: 'export class ModelPage', title: 'ModelPage', notes: [
      ['active$ = this.versions$.pipe(', 'The active model is not stored twice: it is found in the list.'],
      ['model.isActive', 'The API decides, not the analyst. The page only explains the result.'],
      ['report.suspicious', 'Transactions with a score above the threshold.']
    ] }),
    tip('`VersionTable` is used twice: for the comparison and for the history. A model with the id 0 is not saved, so it comes from the comparison.'),
    h('What the graph brings'),
    table(['', 'Precision', 'Recall', 'Frauds missed', 'False alarms'],
      ['Without the graph (9 features)', '93.0 %', '90.5 %', '32', '23'],
      ['With the graph (22 features)', '99.7 %', '97.9 %', '7', '1']),
    list(
      '**Precision:** when the model says "fraud", how often it is right.',
      '**Recall:** the part of the frauds that it finds.',
      'Both are measured on the newest transactions, which the model has never seen.'),
    warning('The data is synthetic, so these numbers are optimistic. Say it before the jury does. The important point is the **difference** between the two lines.'),
    defense('"Same data, same algorithm. With the graph, the model misses 7 frauds instead of 32, with 1 false alarm instead of 23. This is why I use Neo4j."')
  ],
  questions: [
    ['Why is there no button to activate a model?', 'The API activates it only if its precision is 93 % or more and if it finds about as many frauds as the old one. A person cannot activate a bad model by mistake.'],
    ['Why is the task in progress kept in the service?', 'The page is destroyed when the analyst leaves it. The service stays. So when they come back, the buttons are still disabled and the task is announced.'],
    ['Does the training stop when the page is closed?', 'No. The page does not cancel the request, so the training finishes and the message appears on any page.'],
    ['Why load the versions again after a training?', 'If the new model is active, the old one is not any more. The list must show both changes.'],
    ['Is 99.7 % realistic?', 'No, the data is synthetic. A real bank would give lower numbers. What matters is the gain of the graph, measured on the same transactions.']
  ]
};
