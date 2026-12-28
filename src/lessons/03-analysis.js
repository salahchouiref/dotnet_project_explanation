import { code, defense, figure, h, list, p, table, terminal, tip, warning } from './blocks.js';

export const analytics = {
  id: 'graph-analytics', step: 'S04 · Graph analysis', title: 'PageRank, betweenness, Louvain', minutes: 8,
  goal: 'Say in one sentence what each algorithm tells the investigator.',
  blocks: [
    p('**GDS** (Graph Data Science) is a plugin of Neo4j with ready algorithms. We use three of them to help the **investigators**.'),
    table(['Algorithm', 'Question', 'Who it reveals'],
      ['**PageRank**', 'Does a lot of money arrive here, directly or not?', 'A collector'],
      ['**Betweenness**', 'Is this account a bridge between many others?', 'A mule'],
      ['**Louvain**', 'Which accounts form a group?', 'A gang that shares phones, IPs and transfers']),
    h('How GDS works'),
    p('GDS never works on the real graph. It makes a **copy in memory** (a "projection") with only what it needs, runs the algorithm, writes the result on the real nodes, and deletes the copy.'),
    code('Infrastructure/Graph/GraphAnalyticsService.cs', { start: 'private async Task<long> AnalyseMoneyFlowAsync', title: 'PageRank and betweenness', notes: [
      ['NewGraphName()', 'A different name each time. Two analyses at the same moment do not disturb each other.'],
      ["gds.graph.project($graph, 'Account', 'TRANSFERRED_TO')", 'The copy: only the accounts and the money links, **with their direction**.'],
      ['gds.pageRank.write', '`write` saves the result on each account, in the property `pagerank`.'],
      ['gds.betweenness.write', 'The same for the bridges.'],
      ['finally', 'Always executed, even after an error: the copy must not stay in memory.']
    ] }),
    code('Infrastructure/Graph/GraphAnalyticsService.cs', { start: 'private async Task<long> FindCommunitiesAsync', title: 'Louvain', notes: [
      ["['Account', 'Device', 'IP']", 'This copy also has the devices and the IPs. Two accounts with the same phone become close, even without a transfer.'],
      ["orientation: 'UNDIRECTED'", 'For a group, the direction does not matter: who pays whom is not important, only that they are linked.'],
      ['gds.louvain.write', 'Gives the same `communityId` to all the members of a group.'],
      ['collect(a) AS members', 'Counts the members of each community and saves the size on each account.']
    ] }),
    h('Why the model does not use them'),
    p('These results use the **whole** graph, so also what happened **after** a transaction. A model that learns with them would know the future. To be honest, we would have to run them again for each past day.'),
    p('We measured if it was worth it: the precision was the same without them (98.5 to 98.7 %). So they stay for the humans, and the query of the model is much simpler.'),
    defense('"I tried these algorithms as features. They did not improve the precision, and they look at the whole graph, future included. So I kept them for the investigators only."')
  ],
  questions: [
    ['What is a GDS projection?', 'A copy of a part of the graph in memory. The algorithms run on it, write their result on the real nodes, then the copy is deleted.'],
    ['Why does Louvain use an undirected graph?', 'It looks for groups. Being linked is what counts, not who sent the money.'],
    ['Why is PageRank not a feature of the model?', 'It is computed on the whole graph, future included, so it would be a data leak. And the tests showed no gain.'],
    ['Which algorithm reveals a mule?', 'Betweenness: a mule is a bridge between many victims and the collector.']
  ]
};

export const features = {
  id: 'features', step: 'S04 · Graph analysis', title: 'The 22 features', minutes: 14,
  goal: 'Explain how a transaction becomes numbers, and why no feature can see the future.',
  blocks: [
    p('A model does not understand "an account with a shared phone". It only understands numbers. A **feature** is one number that describes the transaction. We use 22, in three groups.'),
    figure('featureGroups', 'The real features of two transactions of the bank. Look at the pass-through ratio.'),
    table(['Group', 'What it looks at', 'Examples'],
      ['**Basic** (9)', 'The transaction and the habits of the sender', 'amount, hour, new phone, age of the accounts'],
      ['**Graph** (8)', 'The links around the two accounts', 'accounts on this phone, payers of the receiver, shared phone'],
      ['**Velocity** (5)', 'The last 24 hours', 'transfers sent, accounts paid, pass-through ratio']),
    h('Each feature, and the fraud it helps to find'),
    code('Core/Models/TransactionFeatures.cs', { start: 'public class TransactionFeatures', title: 'TransactionFeatures', notes: [
      ['public bool? IsFraud', 'The answer. It is **not** a feature: the model must never see it when it scores.'],
      ['public float LogAmount', 'The logarithm makes 100 and 200 as different as 1,000 and 2,000. A huge amount does not crush the others.'],
      ['public float AmountToSenderAverage', '5 means "five times more than usual". 1,000 MAD is normal for one person and strange for another.'],
      ['public float NewDeviceForSender', 'A thief uses their own phone. This stays true even for the careful attackers.'],
      ['public float ReceiverAgeDays', 'The accounts of the criminals are often some days old.'],
      ['public float DeviceAccountCount', 'Ring and mule network: many accounts on the same phone.'],
      ['public float ReceiverPayerCount', 'Mule and collector: paid by many different people.'],
      ['public float SharedDevice', 'The sender and the receiver use the same phone: a ring, or a family.'],
      ['public float ReceiversLast24h', 'Structuring: 8 to 15 different receivers in one hour.'],
      ['public float PassThroughRatio', 'Mule: it sends 85 to 95 % of what it just received, so the ratio is near 0.9.']
    ] }),
    h('The rule: never see the future'),
    figure('leak', 'Move the date. A feature only counts the links that exist at that moment.'),
    p('When a transaction arrives, the next ones do not exist yet. So a feature must only count what happened **before**. If the training uses the future, the results look excellent and then the model fails in real life. This mistake is called a **data leak**.'),
    p('It really happened in this project: the first version counted the phones on the whole graph, and reached 100 % precision. With the date filter, it was 99.2 % on the same split. The first number was false.'),
    h('The query'),
    code('Infrastructure/Graph/FeatureRepository.cs', { start: 'private const string ReturnFeatures', end: 'ORDER BY now DESC', title: 'One query, 22 features', notes: [
      ['MATCH (s:Account)-[:SENT]->(t)', '`t` is the transaction, already found. We add the sender `s`, the receiver `r`, the device `d` and the IP.'],
      ['t.timestamp - 86400 AS yesterday', '`now` is the date **of the transaction**, not of today. `yesterday` is 24 hours before.'],
      ['We write (p) and not (p:Transaction)', 'A real speed problem: with the label, Neo4j chose the date index and read all the transactions. Without it, it follows the links of the account. 20 times faster.'],
      ['// 1. What the sender sent before', 'A small query for each transaction. `CALL (s, now, yesterday)` gives it these three values.'],
      ['OPTIONAL MATCH', '`OPTIONAL`: a new customer has no past transaction, but we still want a row (with 0).'],
      ['WHERE p.timestamp < now', '**The rule**: only the past.'],
      ['count(CASE WHEN p.timestamp >= yesterday', 'Counts only the transactions of the last 24 hours. `CASE` gives null for the others, and `count` ignores null.'],
      ['// 2. What the sender received', 'For the pass-through ratio.'],
      ['// 3. What the receiver received', 'How many people paid this account, in total and in the last 24 hours.'],
      ['CASE WHEN sentCount = 0 THEN 0 ELSE t.amount / averageAmount', 'Without history, there is no average: 0, and no division by zero.'],
      ['CASE WHEN usesDevice.firstAt < now', 'The phone was used before? Then it is not new.'],
      ['WHERE u.firstAt <= now } AS DeviceAccountCount', 'The date on the link gives the rule for the graph features too.'],
      ['AS SharedDevice', 'Is there a phone linked to both accounts at that moment?'],
      ['AS PassThroughRatio', 'The amount, divided by what was received in the last 24 hours.']
    ] }),
    tip('Training and live scoring use **the same query**. If they were different, the model would receive numbers that it never learned.'),
    code('Infrastructure/Graph/FeatureRepository.cs', { start: 'public class FeatureMapping', title: 'An empty answer is allowed', notes: [
      ['UseDefaultMapping()', 'The driver fills the properties that have the same name as the columns.'],
      ['optional: true', 'A live transaction has no known answer, so `IsFraud` is null. Without this line, the driver refused the row and scoring failed. The bug was found by the test of the live simulator.']
    ] }),
    h('What the graph brings'),
    figure('comparison', 'Measured on the 9,399 newest transactions, 338 of them frauds.'),
    defense('"With the graph, the model misses 7 frauds instead of 32, and gives 1 false alarm instead of 23. That is what the links are worth."')
  ],
  questions: [
    ['What is a feature?', 'One number that describes a transaction. The model only sees these 22 numbers.'],
    ['What is a data leak?', 'Using information that would not exist in real life when the decision is made, such as later transactions. The test results look too good, and the model fails in production.'],
    ['How do you prevent it?', 'Every count is filtered by date: timestamp < now for the transactions, firstAt <= now for the links.'],
    ['Which feature reveals a mule?', 'PassThroughRatio: the mule sends 85 to 95 % of what it received in the last 24 hours. ReceiverPayerCount also helps.'],
    ['Why use a logarithm for the amount?', 'The amounts go from 1 to several thousands. The logarithm brings them closer, so a few huge values do not dominate.']
  ]
};
