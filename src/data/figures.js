// The content of the interactive figures. The drawing is in src/components/Figure.jsx.

export const pipelineSteps = [
  { title: 'Arrive', text: 'A payment is sent to `POST /api/transactions`. The controller checks it: an amount above 0, two different accounts, a new id.', where: '`TransactionsController.Ingest`' },
  { title: 'Save', text: 'The transaction becomes a node in Neo4j, linked to the two accounts, the device and the IP.', where: '`TransactionGraphRepository.IngestAsync`' },
  { title: 'Describe', text: 'One Cypher query turns the transaction and its neighbours into 22 numbers, using only what happened before.', where: '`FeatureRepository.GetByIdAsync`' },
  { title: 'Score', text: 'The LightGBM model gives a risk between 0 and 1. It is written on the transaction, the accounts and the money link.', where: '`ModelService.ScoreAsync`' },
  { title: 'Alert', text: 'If the score reaches the threshold of the active model, an alert is created in PostgreSQL.', where: '`TransactionProcessor.ProcessAsync`' },
  { title: 'Investigate', text: 'The analyst opens a case, follows the money in the graph, and decides: fraud or legit.', where: '`CasesController`, `InvestigationController`' },
  { title: 'Learn', text: 'After 20 new decisions, a new model is trained. If it is good enough, it replaces the old one.', where: '`RetrainWorker`' }
];

export const alertSteps = [
  { title: 'New', text: 'The score reached the threshold, or an analyst created the alert by hand. Nobody has checked it yet.', where: '`TransactionProcessor`, `AlertsController.Create`' },
  { title: 'Dismissed', text: 'False alarm. The alert is finished, and a **legit** decision is saved for the transaction.', where: '`AlertsController.Dismiss`' },
  { title: 'In a case', text: 'The alert joins the open case of the sender. If there is none, a case is created.', where: '`AlertsController.OpenCase`' },
  { title: 'Decisions', text: 'In the case, the analyst says **fraud** or **legit** for each transaction, and writes notes.', where: '`CasesController.Decide`' },
  { title: 'Case closed', text: 'The analyst writes the conclusion. The case cannot change any more.', where: '`CasesController.Close`' }
];

export const loopSteps = [
  { title: 'Score', text: 'The active model scores each new transaction, and creates the alerts.', where: '`TransactionProcessor`' },
  { title: 'Decide', text: 'An analyst dismisses the alert, or says fraud or legit in a case. Each answer is a row of `Decisions`.', where: '`AlertsController`, `CasesController`' },
  { title: 'Count', text: 'Every minute, the worker counts the decisions made since the last training. It needs 20.', where: '`RetrainWorker`' },
  { title: 'Train', text: 'A new model learns from the history, corrected by the analysts.', where: '`ModelService.TrainAsync`' },
  { title: 'Check', text: 'At least 93 % precision, and a recall not more than 2 points lower? Then it becomes active. If not, the old one stays.', where: '`ModelService.TrainAsync`' },
  { title: 'Score again', text: 'The new model gives a new score to every transaction, and the loop starts again.', where: '`ModelService.ScoreAllAsync`' }
];

export const clickSteps = [
  { title: 'Click', text: 'The analyst clicks **Dismiss**. The table announces it with `dismiss.emit(alert)`.', where: '`alert-table.html`' },
  { title: 'Dialog', text: 'The parent fills its signal `action`, so the dialog opens. The analyst can write a comment.', where: '`alerts.html`, `AlertDialog`' },
  { title: 'Service', text: 'The parent calls the service, which adds the name of the analyst and sends `POST /api/alerts/{id}/dismiss`.', where: '`AlertService.dismiss`' },
  { title: 'Proxy', text: 'The call goes to port 4200. The Angular server passes it to the API on port 5080.', where: '`proxy.conf.json`' },
  { title: 'API', text: 'The controller marks the alert as dismissed, and saves a **legit** decision in PostgreSQL and a label in Neo4j.', where: '`AlertsController.Dismiss`' },
  { title: 'Screen', text: 'After the positive answer, the service sends a new list with `next()`. The row disappears, and the number in the menu is updated.', where: '`AlertService.removeFromList`, `StatsService.load`' }
];

const node = (id, type, x, y, name, more) => ({ id, type, x, y, name, ...more });

export const networks = {
  model: {
    label: 'The graph model: accounts, a transaction, a device and an IP address', width: 640, height: 330,
    nodes: [
      node('sender', 'honest', 90, 90, 'Account', { r: 40, under: 'sender' }),
      node('tx', 'transaction', 320, 90, 'Transaction', { r: 46 }),
      node('receiver', 'honest', 550, 90, 'Account', { r: 40, under: 'receiver' }),
      node('device', 'device', 230, 270, 'Device', { r: 34 }),
      node('ip', 'ip', 420, 270, 'IP', { r: 34 })
    ],
    links: [
      { from: 'sender', to: 'tx', text: 'SENT' }, { from: 'tx', to: 'receiver', text: 'RECEIVED_BY' },
      { from: 'tx', to: 'device', text: 'VIA_DEVICE', dx: 48, dy: 4 }, { from: 'tx', to: 'ip', text: 'FROM_IP', dx: 40, dy: 4 },
      { from: 'sender', to: 'device', text: 'USES_DEVICE', dx: -52, dy: 8 }
    ],
    details: {
      sender: '**Account**: `id`, `name`, `createdAt`, `maxRiskScore`, and the results of the graph analysis. It is also linked to its IPs (`USES_IP`), and to each account it paid (`TRANSFERRED_TO`, one summary link).',
      receiver: '**Account**: the same kind of node. An account can send and receive.',
      tx: '**Transaction**: `amount`, `timestamp`, `channel`, `isFraud` (known answer), `riskScore` (model), `analystLabel` (analyst). It is linked to four nodes: this is why it is a node and not a link.',
      device: '**Device**: a phone or a computer. When many accounts use the same one, it is suspicious.',
      ip: '**IP**: the internet address. The link `USES_IP` keeps the date of the first use (`firstAt`).'
    }
  },
  ring: {
    label: 'A ring: four accounts send money in a circle and use the same phone', width: 420, height: 320,
    nodes: [
      node('a', 'risk', 210, 44, 'A'), node('b', 'risk', 360, 160, 'B'), node('c', 'risk', 210, 276, 'C'), node('d', 'risk', 60, 160, 'D'),
      node('phone', 'device', 210, 160, 'Phone', { r: 30 })
    ],
    links: [
      ...[['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a']].map(([from, to]) => ({ from, to, kind: 'risk' })),
      ...['a', 'b', 'c', 'd'].map(from => ({ from, to: 'phone', kind: 'uses' }))
    ]
  },
  mule: {
    label: 'A mule network: victims, mules and a collector', width: 600, height: 320,
    nodes: [
      ...[40, 100, 160, 220, 280].map((y, i) => node(`v${i}`, 'honest', 60, y, `V${i + 1}`, { r: 20 })),
      node('m0', 'risk', 300, 80, 'Mule', { r: 28 }), node('m1', 'risk', 300, 240, 'Mule', { r: 28 }),
      node('col', 'risk', 520, 160, 'Collector', { r: 42 })
    ],
    links: [
      ...[['v0', 'm0'], ['v1', 'm0'], ['v2', 'm0'], ['v2', 'm1'], ['v3', 'm1'], ['v4', 'm1']].map(([from, to]) => ({ from, to })),
      { from: 'm0', to: 'col', kind: 'risk', text: '85 to 95 %', dy: -14, dx: 14 }, { from: 'm1', to: 'col', kind: 'risk', text: '85 to 95 %', dy: 22, dx: 14 }
    ]
  },
  structuring: {
    label: 'Structuring: one account sends many small transfers to new accounts', width: 600, height: 320,
    nodes: [
      node('v', 'honest', 90, 160, 'Victim', { r: 36 }),
      ...[989, 942, 975, 913, 960, 998].map((amount, i) => node(`d${i}`, 'risk', 500, 30 + i * 52, 'New', { r: 21 }))
    ],
    links: [989, 942, 975, 913, 960, 998].map((amount, i) => ({ from: 'v', to: `d${i}`, kind: 'risk', text: `${amount} MAD`, dx: 90, dy: -4 + (i - 2.5) * 5 }))
  },
  hub: {
    label: 'Two honest customers linked only by a big shop', width: 560, height: 240,
    nodes: [
      node('a', 'honest', 70, 120, 'A'), node('shop', 'honest', 280, 120, 'Shop', { r: 40, under: '500 customers' }), node('b', 'honest', 490, 120, 'B'),
      ...[[180, 30], [240, 28], [320, 28], [380, 30]].map(([x, y], i) => node(`c${i}`, 'honest', x, y, '', { r: 9 }))
    ],
    links: ['a', 'b', 'c0', 'c1', 'c2', 'c3'].map(from => ({ from, to: 'shop' }))
  }
};

export const tables = [
  { name: 'Alerts', text: 'A suspicious transaction. The column `TransactionId` is **unique**: one alert at most for each transaction.', columns: [['Id', 'Primary key'], ['TransactionId', 'Id in Neo4j, unique'], ['SenderId, ReceiverId', 'The two accounts'], ['Amount', 'Amount of money'], ['RiskScore', 'Score of the model, can be empty'], ['Status', 'New, InCase or Dismissed'], ['FraudCaseId', 'Foreign key to Cases, can be empty'], ['CreatedAt', 'Date']] },
  { name: 'Cases', text: 'The investigation of **one account**. An account has one open case at a time.', columns: [['Id', 'Primary key'], ['AccountId', 'Id in Neo4j'], ['Analyst', 'Who opened it'], ['Status', 'Open or Closed'], ['Resolution', 'The conclusion, empty while the case is open'], ['CreatedAt, ClosedAt', 'Dates']] },
  { name: 'Notes', text: 'What the analysts write in a case.', columns: [['Id', 'Primary key'], ['FraudCaseId', 'Foreign key to Cases'], ['Analyst', 'Author'], ['Text', 'The note'], ['CreatedAt', 'Date']] },
  { name: 'Decisions', text: 'The answer for one transaction. To correct it, add a new row: **the newest counts**.', columns: [['Id', 'Primary key'], ['FraudCaseId', 'Foreign key to Cases, empty when an alert was dismissed'], ['TransactionId', 'Id in Neo4j'], ['IsFraud', 'true = fraud, false = legit'], ['Analyst', 'Who decided'], ['Comment', 'Why'], ['CreatedAt', 'Date, used to find the newest']] },
  { name: 'Models', text: 'Each trained model, even the refused ones.', columns: [['Id', 'Primary key'], ['IsActive', 'Only one is true'], ['Threshold', 'The limit chosen for this model'], ['Precision, Recall', 'Results on the test'], ['FraudsFound, FraudsMissed, FalseAlarms', 'The counts behind them'], ['FeatureCount, TrainingRows, TestRows, DecisionsUsed', 'How it was trained'], ['Content', 'The model itself, as bytes']] }
];
