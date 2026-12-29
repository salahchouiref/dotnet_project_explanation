import { code, defense, h, list, p, steps, table, tip, ui, warning } from './blocks.js';

const step = 'S10 · Investigation views';

export const investigationViews = {
  id: 'investigation-views', step, title: 'Accounts, paths, rings', minutes: 10,
  goal: 'Explain how the analyst goes from a ring to the proof, and how the views load their data.',
  blocks: [
    p('S08 gave the API five questions to ask the graph. S10 gives them a screen. The backend did not change.'),
    table(['Address', 'View', 'Question'],
      ['`/accounts?q=`', 'Accounts', 'Who is this customer? Without a text: the 20 most risky accounts'],
      ['`/accounts/:id?graph=`', 'One account', 'What is around it? Where does the risky money go?'],
      ['`/paths?from=&to=`', 'Paths', 'How are these two accounts linked?'],
      ['`/rings`', 'Rings', 'Who sends money in a circle?'],
      ['`/communities`', 'Communities', 'Which groups have many risky accounts?']),
    tip('The question is always **in the URL**. So the Back button, the reload and the bookmarks work, and an analyst can send a link to a colleague.'),
    h('One service for the five questions'),
    code(ui('src/app/core/services/investigation.service.ts'), { start: 'export class InvestigationService', title: 'InvestigationService', notes: [
      ['graphSubject = new', 'The neighbours, the money flow and the paths have the same shape: `GraphView`. So one subject is enough, and one component draws all of them.'],
      ['loadNeighborhood(id', 'depth 1: the direct links. depth 2: also the links of the neighbours.'],
      ['loadFlow(id', 'Only the transfers with a risk of 50 % or more, 5 transfers at most.'],
      ['private load<T>(', '`T` is a **generic** type, as in `GenericRepository<T>`: the same code for a graph, a list of rings or a list of communities.'],
      ['subject.next(null)', 'Forget the old data. The graph of the last account is never shown by mistake.'],
      ['finalize(', 'Success, error or cancel: the "Loading" text disappears.']
    ] }),
    h('The guard loads the account'),
    code(ui('src/app/core/guards/account.guard.ts'), { start: 'export const accountGuard', end: '};', title: 'accountGuard', notes: [
      ["paramMap.get('id')", 'The `:id` of the address `/accounts/ACC-003147`.'],
      ['.load(id)', 'The guard waits for the answer of the API. A guard can return an observable.'],
      ['map(() => true)', 'The account exists: the view opens, and its data is already in `account$`.'],
      ['error.status === 404', 'The API says that it does not exist: explain it.'],
      ['of(search)', 'Go back to the search. The view never opens empty.']
    ] }),
    h('Listen to two parts of the URL'),
    code(ui('src/app/views/account/account.ts'), { start: 'constructor()', title: 'AccountPage', notes: [
      ['paramMap.pipe(', 'From one account to another, Angular **keeps the same component**. The constructor does not run again, so we listen to the id.'],
      ['combineLatest([id$, this.tab$])', 'Gives the two last values each time one of them changes: another account, or another tab.'],
      ['switchMap(([id, tab])', '`switchMap` cancels the old request, then loads the new graph. `catchError` is important: without it, one error would stop the listening for ever.'],
      ['takeUntilDestroyed()', 'Stops when the view is closed.']
    ] }),
    h('A list: the rings'),
    code(ui('src/app/views/rings/rings.html'), { start: '<ul>', end: '</ul>', title: 'rings.html', notes: [
      ['ring.totalAmount', 'All the money sent in the circle.'],
      ['ring.sharedDevices.length', 'The proof: people who do not know each other do not share a phone.'],
      ['@for (id of ring.accountIds', 'The accounts, in the order of the money.'],
      ['[queryParams]=', 'Opens the account directly on the tab "Risky money sent".']
    ] }),
    h('The demo for the jury'),
    steps(
      ['Open Rings', '25 rings are found. They are the 25 rings hidden by the simulator.'],
      ['Open the ring of 115,970 MAD', 'Click `ACC-003147`: the money goes around the four accounts.'],
      ['Click "Links of the neighbours"', 'The device and the IP shared by the criminals appear.'],
      ['Open Paths', 'From `ACC-003099` to `ACC-003101`: linked by the money, a device and an IP.']),
    warning('The money flow stops after 5 transfers. A ring of 6 or 7 accounts does not close its circle in "Risky money sent". Use "Links of the neighbours". For the demo, choose a ring of 4.'),
    defense('"A list of transactions does not show a ring. The graph shows it in one second: four accounts, the money in a circle, and the same phone."')
  ],
  questions: [
    ['Why does the guard load the account, and not the view?', 'So the view never opens for an account that does not exist. The guard goes back to the search with a message.'],
    ['Why listen to paramMap instead of reading the id once?', 'From one account to another, Angular keeps the same component. The constructor runs only once, so the id must be observed.'],
    ['What does combineLatest do?', 'It keeps the last value of each observable, and gives them together each time one changes. Here: the account and the tab.'],
    ['What is the generic method load<T>?', 'One method for the five calls. T is the type of the answer: a graph, rings or communities. The same code is not written five times.'],
    ['Why is an account red at 8 % but the rings start at 50 %?', 'Red uses the threshold of the model (0.08), the same rule as the alerts. The investigation uses 50 %, to show only the strong cases.']
  ]
};

export const graphDrawing = {
  id: 'graph-drawing', step, title: 'Draw the graph', minutes: 8,
  goal: 'Explain how the JSON of the API becomes a drawing.',
  blocks: [
    p('The API sends two lists: the nodes and the links. The library **Cytoscape.js** places them and draws them.'),
    code(ui('src/app/core/models/graph-view.model.ts'), { title: 'The data to draw', notes: [
      ["type: 'Account' | 'Device' | 'IP'", 'Only these three texts are accepted. TypeScript refuses a typing mistake.'],
      ['source: string', 'The id of the first node. For the money, the sender.'],
      ['interface GraphView', 'The same shape as the class `GraphView` of the backend.']
    ] }),
    h('From the data to the drawing'),
    code(ui('src/app/shared/graph-canvas/graph-canvas.ts'), { start: 'export class GraphCanvas', title: 'GraphCanvas', notes: [
      ['input.required<GraphView>()', 'The parent gives the graph. This component does not call the API.'],
      ['toSignal(', 'Turns an observable into a signal, because `effect` only follows signals.'],
      ['viewChild.required', 'The `<div #canvas>` of the page, where Cytoscape draws.'],
      ['effect((onCleanup)', 'Runs again **each time** a signal used inside changes: the graph, the focus or the threshold.'],
      ['this.cy?.destroy()', 'Before a new drawing, delete the old one. Otherwise it would stay in memory.'],
      ['const riskClass', 'Red from the threshold of the model, the same rule as the risk badge.'],
      ['...nodes.map(', 'Each node of the API becomes an element of Cytoscape. Its `classes` choose its style.'],
      ["name: 'cose'", 'The layout places the points: the links pull them together like springs, and the points push each other away. So a group is easy to see.'],
      ["on('tap', 'node.Account'", 'A click on an account opens it. A device has no page.']
    ] }),
    h('The style'),
    code(ui('src/app/shared/graph-canvas/graph-style.ts'), { start: 'export function graphStyle', title: 'graph-style.ts: almost like CSS', notes: [
      ["'min-zoomed-font-size'", 'Hides the names when they are too small to be read. They come back with the zoom.'],
      ["'node.Device'", 'The selector works like CSS: the nodes with the class `Device`.'],
      ["'node.risky'", 'Written after `node.Account`, so its red replaces the blue.'],
      ["'node.focus'", 'The account of the question: bigger, with a border.'],
      ["'edge.TRANSFERRED_TO'", 'Money: a full line with an arrow and the amount. The other links are dashed.']
    ] }),
    table(['Element', 'Shape', 'Colour'],
      ['Account', 'Circle', 'Red from the threshold, blue below'],
      ['Device', 'Square', 'Amber'],
      ['IP address', 'Diamond', 'Violet']),
    tip('The shape changes too, so a person who does not see the colours well can read the graph.'),
    h('Two details'),
    list(
      '**Keyboard:** a drawing cannot be used without a mouse. The same accounts are also links in a list under the graph.',
      '**Weight:** Cytoscape is about 120 kB. With `loadComponent`, it is downloaded only by the views that draw a graph. The first page did not become heavier.'),
    defense('"The API gives nodes and links, without any idea of the drawing. One component draws them for three different questions. If I change the library, I change one component."')
  ],
  questions: [
    ['Why Cytoscape.js?', 'It is made for graphs: it places the points, and gives the zoom, the movement and the clicks. Writing this by hand would be long.'],
    ['How are the points placed?', 'With a force layout named cose. The links attract the points, and all the points push each other away. The groups appear alone.'],
    ['What is an effect?', 'A function that runs again when a signal that it uses changes. Here, a new graph is drawn as soon as the data changes.'],
    ['Why destroy the old graph?', 'Cytoscape keeps its canvas and its listeners in memory. Without destroy, each new graph would add one more.'],
    ['Why toSignal?', 'The threshold comes from an observable, stats$. An effect follows signals, so toSignal makes the bridge.']
  ]
};
