import { code, defense, figure, h, list, p, steps, table, terminal, tip, warning } from './blocks.js';

export const overview = {
  id: 'overview', step: 'Start', title: 'The big picture', minutes: 6,
  goal: 'Explain the whole project in two minutes, without looking at the code.',
  blocks: [
    p('FraudGraph finds **bank fraud**. Its main idea: a single fraud transaction often looks normal, but the **links around it** do not. Four accounts that send money in a circle, or twenty customers who suddenly pay through the same phone, are easy to see when the data is a graph.'),
    p('So the transactions are stored in **Neo4j**, a graph database. A machine learning model gives each transaction a risk score, and an analyst checks the suspicious ones. The answers of the analyst teach the model.'),
    h('The life of a transaction'),
    figure('pipeline', 'Click a step to see what happens and which class does it.'),
    h('The tools, and why each one'),
    table(['Tool', 'Role', 'Why this one'],
      ['ASP.NET Core (.NET 11)', 'The REST API', 'The subject of the course. Controllers, dependency injection, background services'],
      ['Neo4j 5.26 + GDS', 'Accounts, transactions, devices, IPs', 'Made to follow links: paths, circles, groups'],
      ['PostgreSQL 17 + EF Core', 'Alerts, cases, decisions, trained models', 'Safe business records, with migrations'],
      ['ML.NET + LightGBM', 'The fraud model', 'Trained in C#, inside the API. No Python service to run'],
      ['Angular 22', 'The interface of the analyst', 'Clear structure: components, services, routes, guards'],
      ['Docker', 'Runs the two databases', 'One command, the same versions on every computer'],
      ['Swagger', 'Documentation of the 40 endpoints', 'Try each endpoint in the browser']),
    h('The numbers to know'),
    table(['What', 'Value'],
      ['Transactions in the simulated bank', '62,657'],
      ['Accounts', '3,509'],
      ['Frauds', '1,627 (2.6 %)'],
      ['Precision of the model, on the test', '99.7 %'],
      ['Recall of the model, on the test', '97.9 %'],
      ['Without the graph (9 basic numbers only)', '93.0 % precision, 90.5 % recall'],
      ['Time to save, score and check one live transaction', 'about 0.1 second']),
    defense('"Fraud is a pattern of relationships, not one strange row. I store the bank as a graph, I turn the links into numbers for a model, and the analysts improve the model with their decisions."'),
    warning('The bank is **simulated**. Always say it before the jury asks. A real bank would give lower numbers. What matters is the method, and the gap between "with the graph" and "without the graph".')
  ],
  questions: [
    ['Why a graph database for fraud?', 'Because the proof is in the links: shared devices, money in a circle, many victims who pay the same account. In a graph, following a link is direct. In SQL, each step is one more join.'],
    ['Why two databases?', 'Neo4j answers "who is linked to whom". PostgreSQL keeps the work of the analysts: who decided what, and when. The transaction id and the account id connect the two.'],
    ['What is the difference between precision and recall?', 'Precision: when the model says "fraud", how often it is right. Recall: the part of all the frauds that it finds.'],
    ['Is the data real?', 'No. A generator creates a bank with honest customers and three kinds of fraud. Real bank data is private. The generator also adds honest behaviour that looks strange, so the problem is not too easy.']
  ]
};

export const run = {
  id: 'run-project', step: 'Start', title: 'Run the project', minutes: 7,
  goal: 'Start everything from zero, and know what each command does.',
  blocks: [
    p('You need Docker Desktop, the .NET 11 SDK and Node.js. Run the commands from the root folder of the project.'),
    steps(
      ['Start the databases', 'Docker Desktop must be open. This starts Neo4j and PostgreSQL.'],
      ['Start the API', 'It creates the indexes of Neo4j and the tables of PostgreSQL by itself.'],
      ['Fill the bank and train', 'In Swagger, call the endpoints of the table below, in this order.']),
    terminal('docker compose up -d\ndotnet run --project backend/Web --launch-profile http'),
    table(['Order', 'Endpoint', 'What it does', 'Time'],
      ['1', '`GET /api/health`', 'Checks that the two databases answer', 'instant'],
      ['2', '`POST /api/simulation/seed`', 'Creates the bank in Neo4j', '12 s'],
      ['3', '`POST /api/analytics/refresh`', 'PageRank, betweenness, communities', '17 s'],
      ['4', '`POST /api/model/train`', 'Trains and tests the model', '30 s'],
      ['5', '`POST /api/model/score-all`', 'Gives a score to every transaction', '36 s'],
      ['6', '`POST /api/simulation/live?count=100`', 'Sends live transactions', '50 s']),
    p('Then start the interface in a second terminal. See [The Angular application](#/lesson/angular-start).'),
    terminal('cd frontend/fraud-graph-ui\nnpm install\nnpm start'),
    tip('The interface is at `http://localhost:4200`. Swagger is at `http://localhost:5080/swagger`. The Neo4j Browser is at `http://localhost:7474`.'),
    h('The two databases in Docker'),
    code('docker-compose.yml', { title: 'docker-compose.yml', notes: [
      ['image: neo4j', 'The version is written, not "latest". Everybody gets exactly the same database.'],
      ['"7474:7474"', 'Two ports: 7474 is the web page to look at the graph, 7687 is the one used by the C# driver ("Bolt").'],
      ['NEO4J_AUTH', 'User and password. They are hidden on this site, and they are only for your computer.'],
      ['NEO4J_PLUGINS', 'Installs Graph Data Science (GDS), the library with PageRank and Louvain. The next two lines allow it to run.'],
      ['memory_heap', 'Memory given to Neo4j. The algorithms copy the graph in memory, so they need some.'],
      ['volumes:', 'The data is saved in a volume. If you delete the container, the bank is still there.'],
      ['postgres:', 'The second database, for the alerts, the cases and the models.']
    ] }),
    h('Program.cs: how the API starts'),
    p('`Program.cs` is the first file to read. It does two things: it **registers the services** (who does what), then it **starts the application**.'),
    code('Web/Program.cs', { start: 'var builder = WebApplication', end: 'AddHostedService<RetrainWorker>', title: 'Program.cs: the services', notes: [
      ['AddControllers()', 'Finds all the controllers. The converter sends an enum as a word ("Open") and not as a number (0), which is easier to read.'],
      ['Configure<Neo4jOptions>', 'Reads the "Neo4j" part of `appsettings.json` and puts it in a `Neo4jOptions` object.'],
      ['AddSingleton<Neo4jConnection>', '**Singleton**: one object for the whole life of the API. The Neo4j driver is made to be shared, and it keeps its connections open.'],
      ['AddDbContext', '**Scoped**: a new `DbContext` for each HTTP request. It remembers the objects it loaded, so it must not be shared between two users.'],
      ['AddScoped<IUnitOfWork', 'These three services use the `DbContext`, so they must be scoped too.'],
      ['AddSingleton<LiveSimulator>()', 'Three lines for one object: the controller and the background work must share the **same** simulator. Without this, the controller would start one, and another one would run.'],
      ['AddHostedService<RetrainWorker>', 'A hosted service starts with the API and works in the background.']
    ] }),
    code('Web/Program.cs', { start: 'var app = builder.Build()', end: 'app.Run();', title: 'Program.cs: the start', notes: [
      ['GraphSchema.CreateAsync', 'Creates the constraints and the indexes of Neo4j if they do not exist.'],
      ['catch (Exception ex)', 'If Neo4j is down, the API still starts and writes a clear message. `GET /api/health` shows the problem.'],
      ['CreateScope()', 'The `DbContext` is scoped, but there is no HTTP request here. So we open a scope by hand.'],
      ['MigrateAsync()', 'Applies the missing migrations: it creates or updates the tables of PostgreSQL.'],
      ['app.UseSwagger()', 'The order of these lines is the way of a request: Swagger, then CORS (allows the Angular page), then the controllers.']
    ] })
  ],
  questions: [
    ['What is the difference between Singleton and Scoped?', 'Singleton: one object for the whole application (the Neo4j connection). Scoped: one object for each HTTP request (the DbContext and everything that uses it).'],
    ['What happens if a database is down when the API starts?', 'The API starts anyway. The error is caught and logged, and GET /api/health says which database does not answer.'],
    ['Who creates the PostgreSQL tables?', 'EF Core, with the migrations. Program.cs calls MigrateAsync() when the API starts.'],
    ['What is CORS for?', 'A browser refuses that a page of one address calls another address. CORS allows the Angular page (port 4200) to call the API (port 5080).']
  ]
};

export const layers = {
  id: 'layers', step: 'S02 · Base', title: 'The three layers', minutes: 9,
  goal: 'Follow one request from the browser to the database and back.',
  blocks: [
    p('The solution has the same structure as the class exercise `tree_layers_app`: three projects, and a fourth one for the tests.'),
    figure('layers', 'Web and Infrastructure both depend on Core. Core depends on nothing.'),
    table(['Project', 'Contains', 'Does not know'],
      ['**Core**', 'Entities, models, **interfaces**, the bank simulator', 'Neo4j, PostgreSQL, HTTP'],
      ['**Infrastructure**', 'The code that talks to Neo4j, PostgreSQL and ML.NET', 'HTTP'],
      ['**Web**', 'The controllers and `Program.cs`', 'Cypher and SQL']),
    p('The controller asks for an **interface**, for example `IAccountGraphRepository`. `Program.cs` says which class to give. This is **dependency injection**: the controller never writes `new AccountGraphRepository(...)`.'),
    h('One request, from start to end'),
    p('Example: `GET /api/accounts/ACC-000001`.'),
    h('1. The controller'),
    code('Web/Controllers/AccountsController.cs', { start: '[ApiController]', end: '_accounts = accounts;', title: 'AccountsController: the constructor', notes: [
      ['[ApiController]', 'Checks the request automatically: if a `[Required]` field is missing, the answer is 400 and the method is not called.'],
      ['[Route("api/accounts")]', 'The start of the address for every method of this class.'],
      ['private readonly IAccountGraphRepository', 'An interface, not a class. The controller does not know that Neo4j exists.'],
      ['public AccountsController(IAccountGraphRepository', 'ASP.NET sees this parameter and gives the object registered in `Program.cs`.']
    ] }),
    code('Web/Controllers/AccountsController.cs', { start: '// 3. ACCOUNT DETAILS', end: 'return Ok(account);', title: 'AccountsController: one endpoint', notes: [
      ['// 3. ACCOUNT DETAILS', 'Each action has a numbered comment with its address, as in class.'],
      ['/// <summary>', 'The `///` comments are not only for the reader: Swagger shows them.'],
      ['[HttpGet("{id}")]', '`{id}` in the address becomes the parameter `id` of the method.'],
      ['ProducesResponseType<AccountView>', 'Tells Swagger what the endpoint can answer: 200 with an account, or 404.'],
      ['await _accounts.GetAccountAsync(id)', '`await` waits for the database without blocking the thread. The server can work for other users in the meantime.'],
      ['return NotFound()', 'The repository returned null, so the answer is 404.'],
      ['return Ok(account)', '200, and ASP.NET turns the object into JSON.']
    ] }),
    h('2. The interface (Core)'),
    code('Core/Interfaces/IAccountGraphRepository.cs', { title: 'IAccountGraphRepository', notes: [
      ['public interface', 'The contract: what we can ask, not how it is done.'],
      ['Task<AccountView?>', '`Task` = the answer comes later (async). `?` = it can be null.']
    ] }),
    h('3. The repository (Infrastructure)'),
    code('Infrastructure/Graph/AccountGraphRepository.cs', { start: 'public async Task<AccountView?> GetAccountAsync', title: 'AccountGraphRepository', notes: [
      ['MATCH (a:Account {id: $id})', 'Finds the account. `$id` is a **parameter**: the value is sent apart from the query, so nobody can inject Cypher code.'],
      ['coalesce(a.name, a.id)', '`coalesce(x, y)` returns y when x is missing.'],
      ['COUNT { (a)-[:SENT]', 'Counts the links without reading each transaction.'],
      ['[(a)-[:USES_DEVICE]', 'Builds a list with the ids of all the devices of the account.'],
      ['QueryAsync(cypher, new { id })', 'Sends the query with its parameters.'],
      ['.FirstOrDefault()', 'The first row, or null when the account does not exist.']
    ] }),
    h('The controllers that share this structure'),
    p('All the other endpoints work the same way: check the request, call an interface, return the answer. The status codes always mean the same thing:'),
    table(['Code', 'Meaning', 'Example'],
      ['200', 'Done', 'The list of alerts'],
      ['201', 'Created', 'A new transaction'],
      ['204', 'Done, nothing to return', 'The graph was erased'],
      ['400', 'The request is wrong', 'The sender and the receiver are the same'],
      ['404', 'Not found', 'Unknown account'],
      ['409', 'Not possible in the present state', 'The case is already closed'])
  ],
  questions: [
    ['Why does the controller use an interface?', 'So it does not depend on Neo4j. We could change the database, or give a fake repository in a test, without changing the controller.'],
    ['Where is the link between an interface and its class?', 'In Program.cs: builder.Services.AddSingleton<IAccountGraphRepository, AccountGraphRepository>().'],
    ['Why does Core depend on nothing?', 'It contains the business of the application. The databases and HTTP are details that can change around it.'],
    ['What does async / await bring?', 'While the database works, the thread is free to serve another request. The API can serve more users with the same machine.'],
    ['When do you answer 409 and not 400?', '400: the request itself is wrong. 409: the request is correct, but not possible now, for example adding a note to a closed case.']
  ]
};
