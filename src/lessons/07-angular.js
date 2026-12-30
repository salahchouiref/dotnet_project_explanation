import { code, defense, figure, h, list, p, table, terminal, tip, ui, warning } from './blocks.js';

const step = 'S09 · Angular';

export const angularStart = {
  id: 'angular-start', step, title: 'The Angular application', minutes: 9,
  goal: 'Explain how the interface is organised, how it starts and how it reaches the API.',
  blocks: [
    p('The interface is an **Angular 22** application. It shows the data of the API and sends the actions of the analyst. It never talks to a database.'),
    terminal('cd frontend/fraud-graph-ui\nnpm install\nnpm start'),
    p('The API must run too, on port 5080. Then open `http://localhost:4200`.'),
    h('The folders'),
    table(['Folder', 'Content', 'Same role in the backend'],
      ['`core/models`', 'The shape of the JSON', 'Core / Models'],
      ['`core/services`', 'HTTP calls, and the data in a `BehaviorSubject`', 'Repositories'],
      ['`core/guards`', 'Who can open a page', '-'],
      ['`core/interceptors`', 'What happens to each HTTP answer', '-'],
      ['`layout`', 'The menu and the messages', '-'],
      ['`shared`', 'Small components used by several views', '-'],
      ['`views`', 'One folder for each page', 'Controllers']),
    p('A component has three files: `.ts` (the logic), `.html` (what is shown) and `.scss` (the style of this component only).'),
    h('How it starts'),
    code(ui('src/main.ts'), { title: 'main.ts: the first file', notes: [
      ['bootstrapApplication(', 'Starts Angular with the component `App` and the configuration. There is no `NgModule`: the components are **standalone**, each one lists what it uses in `imports`.']
    ] }),
    code(ui('src/app/app.config.ts'), { title: 'app.config.ts: like Program.cs', notes: [
      ['provideRouter(routes)', 'Turns on the navigation, with our list of routes.'],
      ['provideHttpClient(', 'Turns on the HTTP calls. Every answer passes through `errorInterceptor`.']
    ] }),
    code(ui('src/app/app.ts'), { title: 'app.ts: the root component', notes: [
      ["selector: 'app-root'", 'The name of the HTML tag. It is in `index.html`.'],
      ['<router-outlet />', 'The router puts the current view here.'],
      ['<app-message-bar />', 'Outside the views, so a message stays visible when the page changes.']
    ] }),
    h('The proxy'),
    p('The page is on port 4200 and the API on port 5080. For a browser these are two different sites. The proxy hides this: the browser only talks to port 4200, and the Angular server passes the calls to the API.'),
    code(ui('proxy.conf.json'), { title: 'proxy.conf.json', notes: [
      ['"/api"', 'Each address that starts with `/api`…'],
      ['"target"', '…is sent to the .NET API.'],
      ['"changeOrigin"', 'The API sees a call to its own address.']
    ] }),
    code(ui('angular.json'), { start: '"serve": {', title: 'angular.json: use the proxy', notes: [
      ['"proxyConfig"', 'Read by `npm start`. After a change in the proxy file, start the server again.']
    ] }),
    tip('So the code only says `/api/alerts`, never `http://localhost:5080`. The address of the API is written in one place.'),
    h('A special start'),
    p('The development server uses Vite, and Vite cannot read a folder with a `#` in its name. This project is inside a folder named `c#`: the page was blank.'),
    code(ui('start.cjs'), { title: 'start.cjs, used by npm start', notes: [
      ["folder.includes('#')", 'Without a `#`, nothing special happens.'],
      ['subst P:', 'A Windows command: `P:` becomes a second name of this folder, without the `#`.'],
      ['--poll 1000', 'Windows does not announce the changes in such a drive. So Angular looks at the files every second.'],
      ['ng serve', 'The normal command of Angular, started from `P:`.']
    ] }),
    defense('"The interface is separated from the API. The proxy connects them in development, so the browser sees only one site and the address of the API is in one file."')
  ],
  questions: [
    ['What is a standalone component?', 'A component that lists what it needs in `imports`, without an NgModule. It is the default in modern Angular.'],
    ['What does the proxy do?', 'It receives the calls to /api on port 4200 and sends them to the API on port 5080. The browser sees one site.'],
    ['Is CORS still needed with the proxy?', 'Not for the Angular page in development, because the browser only talks to port 4200. The API still allows port 4200, for a direct call without the proxy.'],
    ['What is the role of the core folder?', 'What the whole application uses, without HTML: models, services, guards and the interceptor.']
  ]
};

export const behaviorSubject = {
  id: 'behavior-subject', step, title: 'Services and BehaviorSubject', minutes: 10,
  goal: 'Explain how the data is shared, and why the page changes alone.',
  blocks: [
    p('The menu, the dashboard and the risk badges need the same numbers. Without a shared place, each one would call the API. So **a service keeps the data**, and everybody listens to it.'),
    list(
      '**Observable**: a flow of values. You `subscribe` to receive them.',
      '**BehaviorSubject**: an observable that also **remembers its last value**, and that we can feed with `next()`.',
      'The `$` at the end of a name says: this is an observable. It is only a habit.'),
    code(ui('src/app/core/services/stats.service.ts'), { title: 'StatsService: the pattern', notes: [
      ["providedIn: 'root'", 'One single instance for all the application, like a singleton in .NET.'],
      ['private readonly statsSubject', 'Private: only this service can change the data. It starts with `null`: nothing is loaded yet.'],
      ['asObservable()', 'The public side: the components can listen, but they cannot write.'],
      ['load(): Observable', 'Prepares the call. **Nothing is sent before somebody subscribes.**'],
      ['tap((stats)', '`tap` does something with the value and lets it pass. Here it puts the answer in the subject, and all the listeners receive it.']
    ] }),
    h('Read it with the async pipe'),
    code(ui('src/app/layout/shell/shell.html'), { start: '<nav aria-label="Main menu">', end: '</nav>', title: 'The number of alerts in the menu', notes: [
      ['stats$ | async', '`async` subscribes, gives the value to the page, updates it, and unsubscribes when the component disappears.']
    ] }),
    warning('With a `subscribe` written by hand, you must also unsubscribe. If you forget, the component stays in memory and continues to work: a memory leak.'),
    h('The ten services'),
    table(['Service', 'Observable', 'Who listens'],
      ['`AnalystService`', '`name$`', 'The menu'],
      ['`StatsService`', '`stats$`', 'Dashboard, menu, risk badge'],
      ['`TransactionService`', '`recent$`', 'Dashboard'],
      ['`SimulationService`', '`status$`', 'Dashboard'],
      ['`AlertService`', '`alerts$`, `loading$`', 'Alerts'],
      ['`AccountService`', '`results$`, `loading$`, `account$`, `transactions$`', 'Accounts, one account'],
      ['`InvestigationService`', '`graph$`, `rings$`, `communities$`, `loading$`', 'One account, paths, rings, communities'],
      ['`CaseService`', '`cases$`, `case$`, `loading$`', 'Cases, one case'],
      ['`ModelService`', '`versions$`, `comparison$`, `work$`', 'Model'],
      ['`MessageService`', '`message$`', 'Message bar']),
    h('Change the list without loading it again'),
    code(ui('src/app/core/services/alert.service.ts'), { start: 'export class AlertService', title: 'AlertService', notes: [
      ['alertsSubject = new', 'Starts with an empty list.'],
      ['this.alertsSubject.next([])', 'Forget the old list, so the alerts of another status are never shown by mistake.'],
      ['params: { status }', 'Builds the address `/api/alerts?status=New`.'],
      ['finalize(', 'Runs at the end in all cases: success, error or cancel. The "Loading" text always disappears.'],
      ['dismiss(id: number', 'The API needs the name of the analyst. The service adds it, the views do not think about it.'],
      ['tap(() => this.removeFromList(id))', 'Only after a positive answer of the API.'],
      ['openCase(id: number', 'Same idea. The answer is the case, so the page can show its number.'],
      ['.value.filter(', '`.value` is the last list. `filter` creates a **new** list without this alert, and `next` sends it: the table changes alone.']
    ] }),
    h('BehaviorSubject or signal?'),
    table(['', 'BehaviorSubject', 'signal'],
      ['Used for', 'Data of the API, shared by several components', 'Small state of one component'],
      ['Example', '`stats$`, `alerts$`', 'Which dialog is open'],
      ['In the page', '`stats$ | async`', '`saving()`'],
      ['Strong point', 'Works with time and HTTP: `tap`, `switchMap`…', 'Very simple']),
    defense('"The service is the only one that writes the data. The components listen to a read-only observable. So the data changes in one place, and every part of the page stays in agreement."')
  ],
  questions: [
    ['What is the difference between a Subject and a BehaviorSubject?', 'A BehaviorSubject has a first value and remembers the last one. A component that subscribes later receives it at once. With a Subject, it waits for the next value.'],
    ['Why asObservable()?', 'To give a read-only side. A component can listen, but cannot call next(). Only the service changes the data.'],
    ['What does the async pipe do?', 'It subscribes, shows each new value, and unsubscribes when the component is destroyed.'],
    ['When is the HTTP request really sent?', 'When somebody subscribes. Calling load() alone only prepares it.'],
    ['Why BehaviorSubject and signals together?', 'The BehaviorSubject shares the data of the API between components and works well with RxJS. A signal is simpler for the small state of one component.']
  ]
};

export const routesGuards = {
  id: 'routes-guards', step, title: 'Routes, guards and errors', minutes: 9,
  goal: 'Explain what happens between a click on a link and the new page.',
  blocks: [
    p('Angular is a **single page application**: the browser loads one page, and the router changes the view when the address changes.'),
    code(ui('src/app/app.routes.ts'), { start: 'export const routes', title: 'app.routes.ts', notes: [
      ["path: 'login'", 'The address `/login`.'],
      ['canActivate: [guestGuard]', 'This guard runs before the view opens.'],
      ["import('./views/login/login')", '**Lazy loading**: the code of this view is downloaded the first time it is opened. The first page is lighter.'],
      ['component: Shell', 'The menu. The views below are shown inside it.'],
      ['canActivateChild: [analystGuard]', 'One line protects all the children, also those added later.'],
      ["redirectTo: 'dashboard'", 'The empty address goes to the dashboard. `full` means: only if the address is completely empty.'],
      ["path: '**'", 'Any other address: "Page not found". It must be the last one, because the router takes the first route that matches.']
    ] }),
    h('The guards'),
    p('A guard is a function that answers a question: can we open this route? It returns `true`, or another address.'),
    code(ui('src/app/core/guards/analyst.guard.ts'), { title: 'analystGuard: a name is needed', notes: [
      ['inject(AnalystService).name', 'A guard is a function, not a class, so it asks for the service with `inject`.'],
      ['return true', 'The view opens.'],
      ['returnUrl: state.url', 'Goes to the sign in, and remembers the requested page.']
    ] }),
    code(ui('src/app/views/login/login.ts'), { start: 'export class Login', title: 'Login: come back to the requested page', notes: [
      ['Validators.pattern(/\\S/)', 'At least one character that is not a space.'],
      ['new FormGroup(', 'Necessary: without `[formGroup]` in the HTML, `(ngSubmit)` does nothing and the browser reloads the page. This bug really happened.'],
      ['markAsTouched()', 'Shows the error message under the field.'],
      ["get('returnUrl')", 'Back to the page that the guard refused, or to the dashboard.']
    ] }),
    code(ui('src/app/core/guards/guest.guard.ts'), { start: 'export const guestGuard', end: '};', title: 'guestGuard: the opposite', notes: [
      ["createUrlTree(['/dashboard'])", 'Already signed in: the sign in page is useless.']
    ] }),
    tip('A guard can also protect the exit of a page: see [The cases and the exit guard](#/lesson/case-views).'),
    warning('This is **not** a security. There is no password, and the API does not check who calls it. A guard runs in the browser, so a user can pass it. Real security is always on the server.'),
    h('The errors, in one place'),
    code(ui('src/app/core/interceptors/error.interceptor.ts'), { start: 'export const errorInterceptor', end: '};', title: 'errorInterceptor', notes: [
      ['return next(request)', 'Sends the request, then looks at the answer.'],
      ['error.error?.detail', 'The API explains its errors: "The alert is already Dismissed." Without an explanation, the API is probably stopped.'],
      ['throwError(() => error)', 'The error continues its way: the view that called can also react.']
    ] }),
    tip('Without the interceptor, each view would need the same code to show an error.'),
    defense('"The guard makes sure that each decision has the name of an analyst. It is a comfort for the user, not a security. For a real bank, I would add a sign in with JWT and check it in the API."')
  ],
  questions: [
    ['What is a guard?', 'A function that runs before a route opens, or before it closes. It returns true, or another address to go to.'],
    ['Difference between canActivate and canActivateChild?', 'canActivate protects the route itself. canActivateChild runs before each child route, so one line protects all the views of the menu.'],
    ['Is the guard a security?', 'No. It runs in the browser, so it can be avoided. The security must be in the API, for example with JWT.'],
    ['What is lazy loading?', 'The code of a view is downloaded only when it is opened for the first time, with loadComponent. The application starts faster.'],
    ['What is an interceptor?', 'A function crossed by every HTTP request and answer. Here it shows the errors of the API. It could also add a token.'],
    ['Why is the ** route the last one?', 'The router takes the first route that matches, and ** matches everything.']
  ]
};

export const angularViews = {
  id: 'angular-views', step, title: 'The dashboard and the alerts', minutes: 11,
  goal: 'Follow a click from the button to the database, and back to the screen.',
  blocks: [
    p('Each view has one **parent** that talks to the services, and small **children** that only show data. The data goes down with `input`, the clicks go up with `output`.'),
    code(ui('src/app/views/dashboard/dashboard.html'), { title: 'dashboard.html', notes: [
      ['[stats]=', 'Square brackets: the parent gives data to the child.'],
      ['(start)="start($event)"', 'Round brackets: the child announces an event, the parent acts. `$event` is the value sent.']
    ] }),
    code(ui('src/app/views/dashboard/simulator-panel/simulator-panel.ts'), { start: 'export class SimulatorPanel', title: 'A child: SimulatorPanel', notes: [
      ['input.required', 'The parent must give this value.'],
      ['output<number>()', 'Announces the number of transactions. The panel does not know the API.'],
      ['Validators.min(1)', 'The same limits as the API: from 1 to 1000. The button is disabled if the number is wrong.']
    ] }),
    h('Live data'),
    p('The page asks the API every 2 seconds. This is called **polling**.'),
    code(ui('src/app/views/dashboard/dashboard.ts'), { start: 'export class Dashboard', title: 'Dashboard', notes: [
      ['timer(0, 2000)', 'A tick now, then one every 2 seconds.'],
      ['exhaustMap(', 'If the API is slow, ignore the ticks until it has answered. The requests never pile up.'],
      ['takeUntilDestroyed()', 'Stops everything when the view is closed. Tested: 0 request after leaving the page.'],
      ['forkJoin(', 'Sends the three requests together, and waits for the three answers.'],
      ['catchError(() => EMPTY)', 'An error would stop the timer for ever. Here the error is dropped and the next tick tries again: the page repairs itself when the API comes back.']
    ] }),
    h('The alerts'),
    code(ui('src/app/views/alerts/alerts.ts'), { start: 'export class Alerts', title: 'Alerts', notes: [
      ['this.route.queryParamMap', 'The status is in the address: `/alerts?status=InCase`. So the Back button and the bookmarks work.'],
      ['signal<AlertAction | null>', 'The alert that was clicked. While it is not null, the dialog is open.'],
      ['switchMap(', 'The status changes: **cancel** the old request and start the new one. An old answer cannot arrive late and replace the good list.'],
      ['finalize(', 'Success or error: close the dialog.'],
      ['this.stats.load()', 'Updates the number in the menu.'],
      ['private send(', 'Chooses the call, and turns its answer into a sentence with `map`.']
    ] }),
    table(['Operator', 'When a new value arrives during a request', 'Used for'],
      ['`exhaustMap`', 'Ignores the new value', 'The timer of the dashboard'],
      ['`switchMap`', 'Cancels the old request', 'The status of the alerts']),
    code(ui('src/app/views/alerts/alert-table/alert-table.html'), { start: '<tbody>', end: '</tbody>', title: 'The rows', notes: [
      ['track alert.id', 'Angular recognises each row by its id. When one alert leaves, only one row is removed.'],
      ['<app-risk-badge', 'A shared component, also used in the dashboard.'],
      ["number: '1.2-2'", 'A **pipe** changes how a value is shown: here, always two decimals.'],
      ['@if (canTreat())', 'Only the new alerts have buttons.'],
      ['openCase.emit(alert)', 'The table only announces the click.']
    ] }),
    h('The colour of the risk'),
    code(ui('src/app/shared/risk-badge/risk-badge.html'), { title: 'risk-badge.html', notes: [
      ['value === null', 'A transaction can have no score.'],
      ['[class.suspicious]=', 'Red from the threshold of the active model, given by `GET /api/stats`.']
    ] }),
    p('The first version was red from 70 %. But the threshold of the model is only 0.08, so a real alert with a score of 20 % looked harmless. **The interface must use the same rule as the model.**'),
    h('One click, from start to end'),
    figure('clickFlow', 'The analyst dismisses an alert. Click a step.'),
    defense('"The children only show data, the parent talks to the services, and the services talk to the API. It is the same separation of roles as in the backend."')
  ],
  questions: [
    ['What are input and output?', 'input: data that the parent gives to the child. output: an event that the child announces to the parent.'],
    ['Difference between switchMap and exhaustMap?', 'switchMap cancels the current request when a new value arrives. exhaustMap ignores the new value until the current request is finished.'],
    ['How is the dashboard live without SignalR?', 'It asks the API every 2 seconds with a timer. It is simple, and enough for this project. The cost is some useless requests.'],
    ['What stops the timer?', 'takeUntilDestroyed: it unsubscribes when the view is closed.'],
    ['Why put the status of the alerts in the URL?', 'The Back button works, the page can be reloaded or saved as a bookmark, and it keeps the same filter.'],
    ['Why track in a @for?', 'Angular recognises each item by its id. It changes only the rows that are different, instead of drawing all the table again.']
  ]
};
