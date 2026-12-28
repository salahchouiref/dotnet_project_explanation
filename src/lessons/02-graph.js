import { code, defense, figure, h, list, p, table, terminal, tip, warning } from './blocks.js';

export const graphModel = {
  id: 'graph-model', step: 'S02 · Base', title: 'The bank as a graph', minutes: 7,
  goal: 'Draw the graph model from memory and justify it.',
  blocks: [
    p('A graph has **nodes** (things) and **relationships** (links between them). Both can have properties.'),
    figure('model', 'The graph model. Click a node to see what it stores.'),
    h('The nodes'),
    table(['Node', 'Main properties'],
      ['`Account`', '`id`, `name`, `createdAt`, `maxRiskScore`, and the results of the graph analysis: `pagerank`, `betweenness`, `communityId`'],
      ['`Transaction`', '`id`, `amount`, `timestamp`, `channel`, `isFraud` (known answer), `riskScore` (model), `analystLabel` (analyst)'],
      ['`Device`', '`id`: a phone or a computer'],
      ['`IP`', '`address`: the internet address']),
    h('Three choices to justify'),
    p('**1. A transaction is a node, not a link.** A link in Neo4j connects exactly two nodes. But a transaction is connected to four: the sender, the receiver, the device and the IP. As a node, it can have all these links, plus its score.'),
    p('**2. `TRANSFERRED_TO` is a summary.** Between two accounts there is only one, with the number of transfers, the total, the dates and the highest risk. To search a circle of money, Neo4j follows 3 links and not 6, and there are 40,219 of them for 62,657 transactions.'),
    p('**3. `USES_DEVICE` and `USES_IP` keep the date of the first use** (`firstAt`). With it, we can ask "how many accounts used this phone **at that moment**?". You will see in [the features lesson](#/lesson/features) why it is so important.'),
    tip('All the dates are **Unix seconds**: the number of seconds since 1 January 1970. Comparing two dates is comparing two numbers, and one day is 86,400.'),
    h('Constraints and indexes'),
    code('Infrastructure/Graph/GraphSchema.cs', { title: 'GraphSchema', notes: [
      ['CONSTRAINT account_id', 'Two accounts cannot have the same id. A constraint also creates an **index**, so finding an account by its id is immediate.'],
      ['INDEX transaction_timestamp', 'To read the newest transactions without sorting all of them.'],
      ['INDEX transaction_risk', 'To read the riskiest ones.'],
      ['VerifyConnectivityAsync', 'Fails at once when Neo4j is down. A query would first try again for 30 seconds.'],
      ['foreach (string query', '`IF NOT EXISTS` in each query: running it at each start is harmless.']
    ] }),
    h('Try it in the Neo4j Browser'),
    terminal('// One account and everything around it\nMATCH p = (:Account {id: "ACC-003154"})--() RETURN p\n\n// Three circles of money\nMATCH p = (a:Account)-[:TRANSFERRED_TO*3..5]->(a) RETURN p LIMIT 3', 'Cypher'),
    defense('"A transaction touches four things: two accounts, a device and an IP. A relationship can only join two nodes, so my transactions are nodes."')
  ],
  questions: [
    ['Why is a transaction a node?', 'It is linked to four nodes (sender, receiver, device, IP) and a Neo4j relationship only joins two. It also carries its own data: score, label.'],
    ['What is TRANSFERRED_TO for?', 'It summarises all the transfers between two accounts in one link. The circles and the paths are found much faster.'],
    ['What does a constraint bring?', 'It forbids two nodes with the same id, and it creates an index, so the search by id is fast.'],
    ['How do you read (a)-[:SENT]->(t) in Cypher?', 'Node a, a link of type SENT that goes to node t. Round brackets are nodes, square brackets are links, the arrow is the direction.']
  ]
};

export const saveRead = {
  id: 'save-transactions', step: 'S02 · Base', title: 'Save and read transactions', minutes: 12,
  goal: 'Explain IngestQuery, the most important query of the project.',
  blocks: [
    h('Talking to Neo4j'),
    p('`Neo4jConnection` plays the same role as the `DbContext` for SQL: every query of the project goes through it.'),
    code('Infrastructure/Graph/Neo4jConnection.cs', { start: 'public class Neo4jConnection', title: 'Neo4jConnection', notes: [
      ['IOptions<Neo4jOptions>', 'The address, the user and the password come from `appsettings.json`.'],
      ['AuthTokens.None', 'The Neo4j of the tests has no password. An empty password means: no authentication.'],
      ['GraphDatabase.Driver', 'The driver keeps a group of open connections. This is why the class is a singleton.'],
      ['public async Task<List<IRecord>> QueryAsync', 'The method used everywhere: a query, its parameters, and a list of rows as the answer.'],
      ['ExecutableQuery(cypher)', 'The simple way of the driver: it opens a session, runs a transaction, and tries again after a temporary error.'],
      ['RunInBatchesAsync', 'Some queries manage their own transactions (`IN TRANSACTIONS`). They need a session opened by hand.'],
      ['DisposeAsync()', 'Closes the connections when the API stops.']
    ] }),
    h('IngestQuery: save a transaction'),
    p('One query saves a whole list of transactions, with their accounts, devices, IPs and links. Two words to know:'),
    table(['Word', 'Meaning'],
      ['`MERGE`', 'Find it, or create it when it does not exist'],
      ['`CREATE`', 'Always create'],
      ['`UNWIND`', 'Loop on a list: one row for each element']),
    code('Infrastructure/Graph/TransactionGraphRepository.cs', { start: 'private const string IngestQuery', end: '""";', title: 'IngestQuery', notes: [
      ['UNWIND $rows AS row', 'One query for 1,000 transactions, and not 1,000 queries. This is why the bank is saved in 12 seconds.'],
      ['MERGE (s:Account {id: row.senderId})', '`MERGE`: a customer who already exists is not created again.'],
      ['ON CREATE SET s.createdAt', 'Only when the account is new. An existing account keeps its name and its opening date.'],
      ['CREATE (t:Transaction {', '`CREATE`: a transaction is always new.'],
      ['CREATE (s)-[:SENT]->(t)-[:RECEIVED_BY]->(r)', 'Two links in one line: sender to transaction to receiver.'],
      ['MERGE (s)-[ud:USES_DEVICE]->(d)', 'One link for each device of the sender, even after 100 transactions.'],
      ['ON MATCH SET ud.firstAt', 'The transactions can arrive in any order. If this one is older, its date becomes the first use.'],
      ['MERGE (s)-[tr:TRANSFERRED_TO]->(r)', 'The summary link between the two accounts.'],
      ['ON CREATE SET', 'First transfer: count 1, and the total is the amount.'],
      ['ON MATCH SET', 'Next transfers: add 1 to the count and the amount to the total.']
    ] }),
    code('Infrastructure/Graph/TransactionGraphRepository.cs', { start: 'public async Task<int> IngestAsync', title: 'IngestAsync: from C# to Cypher', notes: [
      ['throw new ArgumentException', 'A safety check: without a date, the features would be wrong. Better to stop.'],
      ['transactions.Select(t => new', 'Prepares the rows with the names used in the query (`row.senderId`...).'],
      ['senderName = t.SenderName ?? t.SenderId', '`??` = "or if it is null". Without a name, we show the id.'],
      ['QueryAsync(IngestQuery, new { rows })', '`$rows` in the query receives this list.']
    ] }),
    h('Read the transactions'),
    code('Infrastructure/Graph/TransactionGraphRepository.cs', { start: 'public async Task<List<TransactionView>> GetRecentAsync', title: 'GetRecentAsync', notes: [
      ['WITH t ORDER BY t.timestamp DESC LIMIT $limit', 'Keep the 50 newest **first**, then read their details. In the other order, Neo4j would read the details of 62,657 transactions.'],
      ['TransactionViewQuery.ReturnDetails', 'The end of the query, shared by the four queries that return transactions.'],
      ['ToTransactionView(record)', 'Turns a row of Neo4j into a C# object.']
    ] }),
    code('Infrastructure/Graph/TransactionViewQuery.cs', { start: 'public const string ReturnDetails', title: 'TransactionViewQuery', end: 'AnalystLabel = record', notes: [
      ['MATCH (s:Account)-[:SENT]->(t)', '`t` was found by the first part of the query. Here we add the sender, the receiver, the device and the IP.'],
      ['record["riskScore"].As<double?>()', '`double?` can be null: a transaction without a score is normal.']
    ] }),
    h('The endpoint'),
    code('Web/Controllers/TransactionsController.cs', { start: 'public async Task<ActionResult<TransactionView>> Ingest(', title: 'POST /api/transactions', notes: [
      ['request.SenderId == request.ReceiverId', 'Checks that `[Required]` and `[Range]` cannot do.'],
      ['statusCode: 409', 'The id already exists: the same transaction must not be saved twice.'],
      ['FillMissingValues(request)', 'Gives an id and the current time when they are missing.'],
      ['_processor.ProcessAsync(request)', 'Saves, scores and creates the alert. See [the live lesson](#/lesson/live).'],
      ['CreatedAtAction', '201, with the address of the new transaction and its content.']
    ] }),
    warning('Never build a query by gluing a value of the user into the text. Always use a parameter (`$id`). It prevents Cypher injection, and Neo4j can reuse the plan of the query.')
  ],
  questions: [
    ['What is the difference between MERGE and CREATE?', 'MERGE finds the node or creates it when it does not exist. CREATE always creates. Accounts use MERGE, transactions use CREATE.'],
    ['Why UNWIND?', 'To save a list with one query. One trip to the database for 1,000 transactions and not 1,000 trips.'],
    ['Why compare the dates in ON MATCH?', 'The transactions can arrive in any order. The first use must stay the oldest date, even if an older transaction arrives later.'],
    ['How do you prevent Cypher injection?', 'The values are parameters ($id, $rows). They are sent apart from the text of the query, so they are never executed.']
  ]
};

export const simulator = {
  id: 'simulator', step: 'S03 · Simulated bank', title: 'The bank simulator', minutes: 13,
  goal: 'Describe the three frauds and prove that the data is not too easy.',
  blocks: [
    p('No bank gives its fraud data. So the project creates one: 60 days, 3,000 customers, 60 shops, and three kinds of fraud. The generator is in **Core**, because it is pure C# without any database.'),
    table(['Kind of account', 'Number', 'Role'],
      ['person', '3,000', 'Honest customers'],
      ['merchant', '60', 'Shops'],
      ['ring', '138', 'Members of the 25 rings'],
      ['mule', '72', 'People who lend their account'],
      ['collector', '15', 'Receives the money of a mule network'],
      ['drop', '224', 'New accounts that receive small transfers']),
    h('The steps'),
    code('Core/Simulation/SyntheticDataGenerator.cs', { start: 'public GeneratedDataset Generate()', title: 'Generate()', notes: [
      ['new SimulationTools(_options)', 'Contains the only `Random` object, created with a **seed** (42).'],
      ['// 1. The honest bank', 'First the normal life: families, shops, friends, payments.'],
      ['// 2. The fraud', 'Then the criminals are added in the middle of the honest customers.'],
      ['OrderBy(t => t.Timestamp)', 'Sort by date, then number them. The ids give no information: a fraud has no special id.'],
      ['Id = $"TX-{i + 1:D7}"', '`D7` = 7 digits: TX-0000001.']
    ] }),
    tip('**Same seed, same bank.** With seed 42 you always get the same 62,657 transactions. This makes the results repeatable: a jury can run it and find your numbers.'),
    h('Fraud 1: the ring'),
    figure('ring', 'Money turns in a circle to hide where it comes from.'),
    code('Core/Simulation/FraudGenerator.cs', { start: 'public void AddRing()', title: 'AddRing', notes: [
      ['_random.Next(4, 8)', 'From 4 to 7 accounts: the second number is not included.'],
      ['_tools.NewDevice()', 'All the members use the same one or two phones, and the same IP. This is the trace in the graph.'],
      ['_tools.Chance(0.5) ? _tools.RandomDays(60, 900)', 'Half of the accounts are old. The model cannot simply learn "new account = fraud".'],
      ['AddCamouflagePurchases', 'Each criminal also buys in normal shops, to look honest.']
    ] }),
    code('Core/Simulation/FraudGenerator.cs', { start: 'private void SendMoneyInCircle', title: 'SendMoneyInCircle', notes: [
      ['_random.Next(3, 6)', 'The money turns 3 to 5 times.'],
      ['if (_tools.Chance(0.5))', 'Half of the rounds happen at night, the others in the day.'],
      ['members[(i + 1) % members.Count]', 'The **modulo** closes the circle: after the last member, `%` gives 0, so the first one.'],
      ['(1 - 0.015 * i)', 'Each step loses 1.5 % (a commission), and the amount changes by 3 % at most. The amounts are never equal.']
    ] }),
    h('Fraud 2: the mule network'),
    figure('mule', 'Many victims, some mules, one collector.'),
    code('Core/Simulation/FraudGenerator.cs', { start: 'private void StealMoney', title: 'StealMoney', notes: [
      ['RandomMoment(from, _tools.End, 0.6)', '60 % of the thefts happen at night.'],
      ['bool isCareful = _tools.Chance(0.25)', 'One attacker in four changes the phone and the IP each time. The link by device disappears, so the model must find something else.'],
      ['_tools.AddTransaction(victim, mule', 'Step 1: the money goes from the victim to a mule, from the phone of the attacker.'],
      ['_random.Next(1, 7) * SimulationTools.Hour', 'Step 2: some hours later...'],
      ['amount * (0.85 + ', '...the mule keeps 5 to 15 % and sends the rest to the collector. This is the feature `PassThroughRatio`.']
    ] }),
    h('Fraud 3: structuring'),
    figure('structuring', 'One big sum cut into many small transfers.'),
    code('Core/Simulation/FraudGenerator.cs', { start: 'public void AddStructuring()', title: 'AddStructuring', notes: [
      ['_structuringDevices.Count < 4', 'The same four phones are used for all these attacks.'],
      ['_random.Next(8, 16)', '8 to 15 transfers.'],
      ['_tools.CreateAccount("drop"', 'Each transfer goes to a different, new account.'],
      ['_random.Next(2, 10) * SimulationTools.Minute', 'Only some minutes between two transfers.'],
      ['_random.Next(900, 1000)', 'Just under 1,000 MAD, to stay below a control limit.']
    ] }),
    h('Honest people who look strange'),
    p('If every honest customer were perfect, any model would reach 100 %. So `HonestBank` adds **noise** on purpose:'),
    list(
      '15 % of the customers open their account during the period: new does not mean criminal.',
      '3 % of the payments are big (1,500 to 9,000 MAD): the rent, a car repair.',
      '6 % happen at night.',
      'Families share a home IP, and sometimes a phone.',
      '30 public Wi-Fi and 12 kiosks are shared by many honest customers.'),
    code('Core/Simulation/HonestBank.cs', { start: 'private void AddNormalTransaction', title: 'A normal payment', notes: [
      ['RandomMoment(', '0.06 = 6 % at night.'],
      ['_tools.Chance(0.4)', '40 % of the payments go to a shop, the others to family and friends.'],
      ['timestamp < receiver.CreatedAt', 'An account cannot receive money before it exists.'],
      ['RandomAmount(60, 0.8)', 'Most amounts are small and a few are much bigger, as in real life (log-normal law).'],
      ['_tools.Chance(0.03)', 'Sometimes a big honest amount.'],
      ['_tools.Pick(_kioskDevices)', 'Sometimes a public computer, used by many people.']
    ] }),
    h('Save it in Neo4j'),
    code('Infrastructure/Simulation/SeedService.cs', { start: 'public async Task<SeedReport> SeedAsync', title: 'SeedService', notes: [
      ['.Generate()', 'The whole bank is created in memory.'],
      ['.Chunk(1000)', 'Groups of 1,000: faster than one by one, and lighter than 62,657 at once.'],
      ['ct.ThrowIfCancellationRequested()', 'Stops the work if the user closes the page.']
    ] })
  ],
  questions: [
    ['Why is the data synthetic?', 'Real fraud data is private. With a generator we know the exact answer for each transaction, and we can repeat the experiment.'],
    ['Is it not too easy for the model?', 'Honest noise is added on purpose: new customers, night payments, big amounts, shared phones and public Wi-Fi. Without the graph, the model misses about 10 % of the frauds, so the problem is real.'],
    ['What is a seed?', 'The start value of the random numbers. The same seed gives exactly the same bank, so the results can be checked by anybody.'],
    ['Describe the three frauds in one sentence each.', 'Ring: accounts send money in a circle. Mule network: stolen money goes through mules to one collector. Structuring: a big sum is cut into transfers just under 1,000 MAD.'],
    ['How does the code close the circle?', 'With the modulo: members[(i + 1) % members.Count]. For the last member, the result is 0, the first one.']
  ]
};
