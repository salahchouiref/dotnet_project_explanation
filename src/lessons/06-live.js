import { code, defense, figure, h, list, p, steps, table, terminal, tip, warning } from './blocks.js';

export const live = {
  id: 'live', step: 'S07 · Real time', title: 'Live transactions', minutes: 10,
  goal: 'Explain the three steps of a live transaction and the background simulator.',
  blocks: [
    p('In real life, a transaction arrives and must be judged **now**. `TransactionProcessor` does it in three steps, in about 0.1 second.'),
    code('Infrastructure/Live/TransactionProcessor.cs', { start: 'public async Task<TransactionScore?> ProcessAsync', title: 'TransactionProcessor', notes: [
      ['// 1. Save it first', 'The features are read from the graph, so the transaction must be there before the scoring.'],
      ['GetActiveAsync()', 'Without a trained model, the transaction is saved without a score. The API still works.'],
      ['_models.ScoreAsync', 'The same query and the same code as for the training.'],
      ['score.IsSuspicious', 'The score reached the threshold: create the alert.']
    ] }),
    tip('The endpoint `POST /api/transactions` **and** the live simulator use this same class. The logic is written once.'),
    h('Invent live transactions'),
    p('For the demo, somebody must send transactions. `LiveScenario` invents them: 95 % are customers who repeat a usual payment, 5 % are an attack.'),
    code('Core/Simulation/LiveScenario.cs', { start: 'public List<IngestTransactionRequest> CreateEvent()', title: 'CreateEvent', notes: [
      ['>= AttackProbability', '`NextDouble()` gives a number between 0 and 1. 95 % of the time, it is above 0.05.'],
      ['CreateRing() : CreateTheft()', 'An attack is a ring (4 transactions) or a theft (8 transfers).']
    ] }),
    code('Core/Simulation/LiveScenario.cs', { start: 'private IngestTransactionRequest Create(', title: 'The real answer stays secret', notes: [
      ['ReceiverCreatedAt = NewAccountDate()', 'Used only if the account is new.'],
      ['SimTruth = isFraud', 'The real answer goes in `SimTruth`, **not** in `IsFraud`. It is used to count the errors, and never given to the model. Otherwise it would be cheating.']
    ] }),
    h('Work in the background'),
    code('Infrastructure/Live/LiveSimulator.cs', { start: 'public class LiveSimulator', title: 'LiveSimulator', notes: [
      ['BackgroundService', 'A class of ASP.NET for a work that runs as long as the API runs.'],
      ['Queue<IngestTransactionRequest>', 'An attack has several transactions. They wait here and leave one by one.'],
      ['public async Task<bool> RunAsync', 'Called by the controller. It only prepares the work and returns at once.'],
      ['transaction.IsFraud == false', 'Learns the habits of the honest customers from the last 5,000 transactions.'],
      ['protected override async Task ExecuteAsync', 'The loop: every half second, send one transaction if some are left.'],
      ['catch (Exception ex)', 'An error stops the simulator, not the API.'],
      ['_scopeFactory.CreateScope()', 'The simulator is a singleton, but the `DbContext` is scoped. We open a small scope for each transaction, like a small HTTP request.'],
      ['if (isFraud && isAlert)', 'Compares the alert with the real answer, to show the results live.']
    ] }),
    h('A test, and its limits'),
    p('600 live transactions were sent: the 164 frauds were found, without a false alarm. These attacks are simple, so it proves that **the system works**. It is not the precision of the model.'),
    h('Why no queue and no SignalR?'),
    table(['First plan', 'Now', 'Why'],
      ['A queue, the score comes later', 'The API scores, then answers', '0.1 second is fast enough, and the answer is complete'],
      ['SignalR pushes to the browser', 'The page asks every 2 seconds', 'Same effect on the screen, much less code']),
    defense('"For thousands of transactions per second, I would put a queue such as Kafka in front of the scoring. For this project, the simple solution answers in 0.1 second."')
  ],
  questions: [
    ['What are the three steps of a live transaction?', 'Save it in Neo4j, compute its features and its score, and create an alert if the score reaches the threshold.'],
    ['Why save before scoring?', 'The features are computed from the graph, so the transaction must be in the graph.'],
    ['Why open a scope in the background service?', 'The service is a singleton and lives as long as the API. The DbContext is scoped and must be short. A scope gives a new one for each transaction.'],
    ['What is SimTruth?', 'The real answer known by the simulator. It is only used to count the errors, and never given to the model.'],
    ['How would you handle 10,000 transactions per second?', 'A queue such as Kafka in front, several scoring services that read it, and features kept in memory.']
  ]
};

export const feedback = {
  id: 'feedback-loop', step: 'S07 · Real time', title: 'The feedback loop', minutes: 6,
  goal: 'Explain how the analysts improve the model without doing anything special.',
  blocks: [
    figure('loop', 'The loop. Click a step.'),
    p('Criminals change their methods, so a model gets old. Here, each decision of an analyst becomes a new lesson for the model. After **20 new decisions**, a new model is trained automatically.'),
    code('Infrastructure/Ml/RetrainWorker.cs', { start: 'protected override async Task ExecuteAsync', title: 'Every minute', notes: [
      ['TimeSpan.FromMinutes(1)', 'Wait one minute, then check.'],
      ['catch (Exception ex)', 'If the training fails, write the error and try again one minute later. The worker never dies.']
    ] }),
    code('Infrastructure/Ml/RetrainWorker.cs', { start: 'private async Task RetrainIfNeededAsync', title: 'Is it time to train?', notes: [
      ['CreateScope()', 'Again a scope, because the worker is a singleton.'],
      ['versions.Count == 0', 'The first model is always trained by a person, with the API.'],
      ['versions.Max(version => version.CreatedAt)', 'The date of the last training. The refused models count too, so the same 20 decisions never start two trainings.'],
      ['decision.CreatedAt > lastTraining', 'Only the decisions made since then.'],
      ['models.TrainAsync()', 'The same method as the endpoint, with the same activation rule.'],
      ['ScoreAllAsync(model)', 'If the new model is active, every transaction receives a new score.']
    ] }),
    p('It was tested: with 19 decisions, nothing happens. With the 20th, a new model is trained, activated, and the 62,667 transactions of the test are scored again.'),
    warning('A model that learns from humans also learns their errors. This is why the **activation rule** exists: a model that became worse is saved, but never used.')
  ],
  questions: [
    ['When is a new model trained?', 'When there are at least 20 decisions made after the last training. The worker checks every minute.'],
    ['What if the analysts make mistakes?', 'The new model is tested before it is used. Below 93 % precision, or with a clearly lower recall, it is not activated.'],
    ['Why count the refused models in the last training date?', 'Otherwise, a refused model would be trained again every minute with the same decisions.']
  ]
};

export const investigation = {
  id: 'investigation', step: 'S08 · Investigation', title: 'Investigate the graph', minutes: 13,
  goal: 'Show what a graph database can do that a table cannot.',
  blocks: [
    p('An alert says "this transaction is suspicious". The analyst then wants to know **who is behind it**. These questions follow links, so they are natural in Neo4j.'),
    table(['Question', 'Method'],
      ['What is linked to this account?', '`GetNeighborhoodAsync`'],
      ['Where did the risky money go, or come from?', '`GetMoneyFlowAsync`'],
      ['How are two accounts linked?', '`GetShortestPathsAsync`'],
      ['Who sends money in a circle?', '`GetRingsAsync`'],
      ['Which groups have many risky accounts?', '`GetCommunitiesAsync`']),
    h('Ignore the hubs'),
    figure('hub', 'Two customers of the same shop are not accomplices.'),
    p('A big shop or a public Wi-Fi is linked to almost everybody. "They paid the same supermarket" proves nothing. So a path never goes **through** a node used by more than 30 accounts.'),
    h('The neighbourhood'),
    code('Infrastructure/Graph/InvestigationRepository.cs', { start: 'public async Task<GraphView> GetNeighborhoodAsync', title: 'GetNeighborhoodAsync', notes: [
      ['string cypher = $$"""', '`$$"""` is a C# text where `{{ }}` inserts a value. The simple `{ }` of Cypher stay as they are.'],
      ['*1..{{depth}}]-(last)', 'Follow 1 or 2 links, in both directions (no arrow). The depth is a number checked by the controller, so there is no injection.'],
      ['nodes(p)[1..-1]', 'The nodes **inside** the path, without the first and the last. A shop can be at the end, not in the middle.'],
      ['ORDER BY length(p)', 'The nearest first, then the riskiest. 200 paths at most, to keep the drawing readable.']
    ] }),
    h('Follow the money'),
    code('Infrastructure/Graph/InvestigationRepository.cs', { start: 'public async Task<GraphView> GetMoneyFlowAsync', title: 'GetMoneyFlowAsync', notes: [
      ['string pattern = outgoing', 'The direction of the arrow changes: where the money goes, or where it comes from.'],
      ['*1..5]->', 'Up to 5 transfers one after the other.'],
      ['link.maxRisk >= $minRisk', 'Every transfer of the chain is risky.'],
      ['links[i].lastAt >= links[i - 1].firstAt', 'The money cannot leave before it arrives.']
    ] }),
    h('The shortest path'),
    code('Infrastructure/Graph/InvestigationRepository.cs', { start: 'public async Task<GraphView> GetShortestPathsAsync', title: 'GetShortestPathsAsync', notes: [
      ['ALL SHORTEST', 'All the paths with the smallest number of links.'],
      ['WHERE n = b OR', 'The rule of the hubs is checked **at each step**. With the rule at the end, the query was still running after two minutes. Now it takes less than 0.2 second. `{1,6}` repeats this small pattern 1 to 6 times.']
    ] }),
    h('The rings'),
    code('Infrastructure/Graph/InvestigationRepository.cs', { start: 'public async Task<List<FraudRing>> GetRingsAsync', title: 'GetRingsAsync', notes: [
      ['MATCH (a:Account)', 'Start from an account `a`...'],
      ['link.maxRisk >= $minRisk]->(:Account)){3,7}', '...follow 3 to 7 risky transfers...'],
      ['(a)', '...and come back to the same `a`: it is a circle.'],
      ['member.id >= a.id', 'The ring A, B, C is also B, C, A. We keep only the one that starts with the smallest id. `single(...)` checks that each account appears only once.'],
      ['reduce(total = 0.0', '`reduce` adds the amounts, like a loop.'],
      ['COLLECT {', 'A small query inside: the phones used by at least two members.']
    ] }),
    p('The simulator hides 25 rings. The query finds **25 rings**, with 138 accounts.'),
    h('From Neo4j to a drawing'),
    code('Infrastructure/Graph/InvestigationRepository.cs', { start: 'private static GraphView ToGraph', title: 'ToGraph', notes: [
      ['SelectMany(path => path.Nodes)', 'All the nodes of all the paths, in one list. `DistinctBy`: a node that is in ten paths is drawn once.'],
      ['Dictionary<string, string> ids', 'The links of Neo4j use internal ids. This dictionary gives our ids (ACC-..., DEV-...).'],
      ['Nodes = nodes.Select', 'Simple nodes and links, ready for the Angular page.']
    ] }),
    defense('"In SQL, a circle of 7 transfers needs 7 joins of the table with itself, and another query for each length. In Cypher, it is one pattern: {3,7}."')
  ],
  questions: [
    ['How do you find a ring in Cypher?', 'A pattern that starts from an account, follows 3 to 7 risky TRANSFERRED_TO links, and comes back to the same account.'],
    ['Why is each ring returned only once?', 'The query only keeps the circle that starts with the smallest account id.'],
    ['What is a hub, and why ignore it?', 'A node linked to almost everybody, such as a big shop. A path through it proves nothing, so it is never crossed.'],
    ['Why was the first path query so slow?', 'The rule of the hubs was checked at the end, so Neo4j tried a huge number of paths. Checked at each step, the bad paths are abandoned at once.'],
    ['How would you do it in SQL?', 'With one self join for each step, or a recursive query. It is longer to write and slower when the length grows.']
  ]
};

export const tests = {
  id: 'tests', step: 'Quality', title: 'The tests', minutes: 6,
  goal: 'Say what is tested, and what is not.',
  blocks: [
    p('There are 11 automatic tests, written with **xUnit**. Each one has three parts: prepare, act, check (`Assert`).'),
    table(['File', 'Tests', 'What they protect'],
      ['`SyntheticDataGeneratorTests`', '5', 'Same seed, same bank. Realistic rate of fraud. Dates in order'],
      ['`ModelTrainerTests`', '2', 'Precision, recall and choice of the threshold, with numbers checked by hand'],
      ['`LiveScenarioTests`', '2', 'The honest payment keeps the habits, the ring is closed, the answer stays secret'],
      ['`InvestigationTests`', '2', 'The real Cypher queries on a real Neo4j']),
    h('A test with numbers checked by hand'),
    code('Tests/ModelTrainerTests.cs', { start: 'public void Measure_counts', title: 'Precision and recall', notes: [
      ['Label = true, Probability = 0.9f', 'A fraud found.'],
      ['Label = true, Probability = 0.4f', 'A fraud missed: 0.4 is below 0.5.'],
      ['Label = false, Probability = 0.8f', 'A false alarm.'],
      ['Assert.Equal(0.5, result.Precision)', '1 found, 1 false alarm: 1 / 2 = 0.5.']
    ] }),
    h('A test with a real database'),
    p('**Testcontainers** starts an empty Neo4j with Docker, only for the test, and deletes it after. So the real queries are tested, not a fake.'),
    code('Tests/InvestigationTests.cs', { start: 'public class InvestigationTests', end: 'Assert.Equal(new List<string> { "PHONE-1" }', title: 'InvestigationTests', notes: [
      ['IAsyncLifetime', 'xUnit calls `InitializeAsync` before each test, and `DisposeAsync` after.'],
      ['await _container.StartAsync()', 'Starts the empty Neo4j.'],
      ['Payment("T1", "A", "B"', 'A very small bank: A, B and C send money in a circle with the same phone. D only pays A.'],
      ['RiskScore = 0.01', 'The payment of D is not risky, so D must not be in the ring.'],
      ['Assert.Single', 'Exactly one ring. Three would mean that the rule "smallest id" is broken.'],
      ['Assert.Equal(6000', '1,000 + 2,000 + 3,000.']
    ] }),
    terminal('dotnet test backend/Tests'),
    warning('Docker Desktop must be running for the two tests with Neo4j. The controllers have no automatic test: they were checked by hand with Swagger. Say it if the jury asks.')
  ],
  questions: [
    ['What is the difference between a unit test and an integration test?', 'A unit test checks one piece of C# alone, in milliseconds. An integration test uses the real database: slower, but it checks the real queries.'],
    ['What does Testcontainers do?', 'It starts a temporary Docker container for the test, here an empty Neo4j, and deletes it at the end.'],
    ['What is not tested automatically?', 'The controllers. They are thin and were checked by hand with Swagger. The next step would be WebApplicationFactory.']
  ]
};
