import { code, defense, figure, h, list, p, steps, table, terminal, tip, warning } from './blocks.js';

export const mlBasics = {
  id: 'ml-basics', step: 'S06 · Machine learning', title: 'Machine learning, simply', minutes: 9,
  goal: 'Understand precision, recall and threshold before reading the code.',
  blocks: [
    p('We do not write the rules of fraud. We show the model thousands of transactions **with their answer**, and it finds the rules. This is **supervised learning**, and the answer is yes or no, so it is a **binary classification**.'),
    h('LightGBM: many small trees that vote'),
    p('A **decision tree** asks questions: "Is the receiver account younger than 10 days? Is the phone new?". One tree is weak. LightGBM builds 300 of them, one after the other, and **each new tree corrects the errors of the previous ones**. This is called *gradient boosting*.'),
    p('The result is a number between 0 and 1: the **risk score**.'),
    h('Four possible results'),
    table(['', 'The model says "fraud"', 'The model says "honest"'],
      ['**Really a fraud**', 'Found', 'Missed fraud'],
      ['**Really honest**', 'False alarm', 'Correct, nothing to do']),
    list(
      '**Precision** = found / (found + false alarms). When it says "fraud", is it right? It is the time of the analysts.',
      '**Recall** = found / (found + missed). Which part of the frauds is found? It is the money of the customers.'),
    h('The threshold'),
    p('The model gives a score. From which score do we create an alert? This limit is the **threshold**. Move it and watch the two numbers:'),
    figure('threshold', 'An example with 40 invented transactions. A low threshold finds more frauds and gives more false alarms.'),
    h('Why not accuracy?'),
    p('Only 2.6 % of the transactions are frauds. A model that always answers "honest" is right 97.4 % of the time, and finds **nothing**. So accuracy is a trap here, and we use precision and recall.'),
    h('Three separate parts'),
    figure('split', 'The transactions are sorted by date, then cut into three parts.'),
    list(
      '**Train (70 %)**: the model learns.',
      '**Validation (15 %)**: we choose the threshold.',
      '**Test (15 %)**: we measure, only once, on transactions that were never used.'),
    p('It is like an exam: if you saw the questions before, your mark means nothing.'),
    warning('The split is **by date**, not random. A ring makes about 20 transactions. With a random split, some would be in the training and others in the test: the model would recognise the same criminals, and the test would be too easy.')
  ],
  questions: [
    ['Why not use accuracy?', 'Fraud is only 2.6 % of the data. Always answering "honest" gives 97.4 % accuracy and finds no fraud.'],
    ['What happens when you lower the threshold?', 'More transactions become alerts: the recall goes up, and the precision usually goes down.'],
    ['Why three parts and not two?', 'The threshold is a choice too. If it were chosen on the test, the test would no longer be new, and the result would be too optimistic.'],
    ['Why split by date?', 'It is the real situation: learn from the past, judge the future. A random split would put the same gang in the training and in the test.'],
    ['How does LightGBM work?', 'It builds many small decision trees one after the other. Each one corrects the errors of the previous ones, and the final score is their sum.']
  ]
};

export const training = {
  id: 'ml-training', step: 'S06 · Machine learning', title: 'Train and measure the model', minutes: 12,
  goal: 'Read ModelTrainer line by line and defend each choice.',
  blocks: [
    p('All the machine learning is in one class: `ModelTrainer`. It does not know the databases. It receives a list and returns a model with its results.'),
    h('Prepare the numbers'),
    code('Infrastructure/Ml/ModelRow.cs', { start: 'public class ModelRow', title: 'ModelRow', notes: [
      ['public bool Label', 'The answer to learn. ML.NET looks for a column with this name.'],
      ['[VectorType(AllFeatures)]', 'ML.NET wants one table of numbers with a fixed size: 22.'],
      ['float[] all =', 'The order is important. A trained model remembers the position of each feature, so if you move one, you must train again.'],
      ['Array.Clear(all, featureCount', 'Puts 0 in the features we do not want. With `featureCount = 9`, the model works without the graph: this is how we compare the two.']
    ] }),
    h('Train'),
    code('Infrastructure/Ml/ModelTrainer.cs', { start: 'public static ModelVersion Train(', title: 'ModelTrainer.Train', notes: [
      ['int trainingEnd = rows.Count * 70 / 100', 'The list is sorted by date, so the first 70 % are the oldest.'],
      ['new MLContext(seed: 42)', 'The start of everything in ML.NET. The seed makes the training repeatable.'],
      ['NumberOfLeaves = 31', 'The size of each tree. Bigger trees learn more details, and can learn by heart (overfitting).'],
      ['NumberOfIterations = 300', '300 trees...'],
      ['LearningRate = 0.05', '...and each one corrects only a little. Small steps are slower but safer.'],
      ['MinimumExampleCountPerLeaf = 10', 'A rule must be true for at least 10 transactions. This prevents rules made for one single case.'],
      ['UnbalancedSets = true', 'Fraud is rare. Each fraud counts more, otherwise the model would ignore them.'],
      ['.Fit(trainingData)', 'The learning happens here.'],
      ['ChooseThreshold(', 'On the next 15 %: `Take` then `Skip` cuts the part between 70 % and 85 %.'],
      ['Measure(Predict(ml, model, rows.Skip(validationEnd))', 'On the last 15 %, never used before. These are the numbers that you present.'],
      ['ml.Model.Save', 'Turns the model into bytes, to store it in PostgreSQL (about 100 KB).']
    ] }),
    h('Choose the threshold'),
    code('Infrastructure/Ml/ModelTrainer.cs', { start: 'public static double ChooseThreshold', title: 'ChooseThreshold', notes: [
      ['Enumerable.Range(5, 95)', 'Tries 0.05, 0.06 ... up to 0.99, and measures each one.'],
      ['result.Precision >= TargetPrecision', 'Keeps those with at least 95 % precision. The goal is 93 %, so there is a margin.'],
      ['OrderByDescending(result => result.Recall)', 'Among them, the one that finds the most frauds.'],
      ['best ??=', 'If none reaches 95 %, takes the most precise one.']
    ] }),
    tip('The chosen threshold is **0.08**, not 0.5. The scores of a model on rare events are not real probabilities. What counts is the order: frauds above, honest below. So always use the threshold of the active model.'),
    h('Measure'),
    code('Infrastructure/Ml/ModelTrainer.cs', { start: 'public static ModelVersion Measure', title: 'Measure', notes: [
      ['int found', 'A real fraud with a score above the threshold.'],
      ['int missed', 'A real fraud with a score below.'],
      ['int falseAlarms', 'An honest transaction with a score above.'],
      ['Math.Max(1, found + falseAlarms)', 'Avoids a division by zero when the model finds nothing.']
    ] }),
    h('The result'),
    figure('comparison', 'Measured on the 9,399 newest transactions, 338 of them frauds.'),
    p('`POST /api/model/compare` computes these two lines again, live, in front of the jury.'),
    warning('After `score-all`, 1,619 of the 1,627 frauds are found. **Do not present this number**: the model learned from most of these transactions. Only the test counts.'),
    defense('"I trained on the first 70 % of the period, chose the threshold on the next 15 %, and measured once on the last 15 %. The model never saw these transactions."')
  ],
  questions: [
    ['Why is the threshold 0.08 and not 0.5?', 'It is chosen on the validation part: the one that finds the most frauds with at least 95 % precision. Fraud is rare, so the scores are not balanced around 0.5.'],
    ['What is overfitting, and how do you limit it?', 'The model learns the training examples by heart and fails on new ones. We use small trees, a small learning rate, at least 10 examples per leaf, and a separate test.'],
    ['How do you compare with and without the graph?', 'Same data, same settings, but the features after the ninth are set to 0. Precision goes from 93.0 to 99.7 %, and recall from 90.5 to 97.9 %.'],
    ['What does UnbalancedSets do?', 'It gives more weight to the rare class. Without it, the model can ignore the frauds and still make few errors. It was chosen on the validation part.'],
    ['Is 99.7 % realistic?', 'Not for a real bank. The data is simulated, so the patterns are cleaner. The method and the gap with the basic model are the real result.']
  ]
};

export const modelService = {
  id: 'model-service', step: 'S06 · Machine learning', title: 'Use the model in the API', minutes: 9,
  goal: 'Explain how a model becomes active and how the scores reach the graph.',
  blocks: [
    p('`ModelTrainer` knows machine learning. `ModelService` knows the application: it reads the data, calls the trainer, then saves the model in PostgreSQL and the scores in Neo4j.'),
    h('Train, then decide'),
    code('Infrastructure/Ml/ModelService.cs', { start: 'public async Task<ModelVersion?> TrainAsync', title: 'TrainAsync', notes: [
      ['GetDecisionsAsync()', 'The answers of the analysts, from PostgreSQL.'],
      ['GetKnownTransactionsAsync(decisions)', 'The 22 features of all the transactions with a known answer.'],
      ['< MinimumFrauds', 'With fewer than 100 frauds, a model has no meaning.'],
      ['ModelTrainer.Train(', 'The previous lesson.'],
      ['model.Precision >= MinimumPrecision', '**The activation rule**: at least 93 % precision...'],
      ['active.Recall - RecallMargin', '...and a recall not more than 2 points below the active model. A bad training can never replace a good model.'],
      ['active.IsActive = false', 'Only one model is active.'],
      ['Models.Insert(model)', 'Even a refused model is saved, with its results. The history stays complete.']
    ] }),
    h('The answers of the analysts come first'),
    code('Infrastructure/Ml/ModelService.cs', { start: 'private async Task<List<TransactionFeatures>> GetKnownTransactionsAsync', title: 'GetKnownTransactionsAsync', notes: [
      ['decisions.TryGetValue', 'If an analyst decided, the decision **replaces** the historical answer.'],
      ['transactions.Reverse()', 'The repository gives the newest first. The training needs the oldest first, for the split by date.'],
      ['transaction.IsFraud != null', 'A live transaction without a decision has no answer: it cannot teach anything.']
    ] }),
    h('Give the scores'),
    code('Infrastructure/Ml/ModelService.cs', { start: 'private async Task<List<TransactionScore>> ScoreAndSaveAsync', title: 'ScoreAndSaveAsync', notes: [
      ['ModelTrainer.Score(model', 'Loads the model from its bytes and computes the scores.'],
      ['probabilities[i] >= model.Threshold', 'The threshold of **this** model decides what is suspicious.'],
      ['SaveRiskScoresAsync(scores)', 'Writes them in the graph.']
    ] }),
    code('Infrastructure/Graph/TransactionGraphRepository.cs', { start: 'public async Task SaveRiskScoresAsync', title: 'SaveRiskScoresAsync', notes: [
      ['SET t.riskScore = row.score', 'The score of the transaction.'],
      ['WITH collect(t) AS scored', 'Waits until all the scores are written, before reading them again.'],
      ['max(other.riskScore) AS highest', 'The risk of an account is the highest score of its transactions, sent or received.'],
      ['// The risk of a money link', 'The same for `TRANSFERRED_TO`. Thanks to this, [the investigation](#/lesson/investigation) can follow only the risky money.'],
      ['SET link.maxRisk = highest', 'It is computed again each time, because a new model can give a lower score.']
    ] }),
    h('The table Models'),
    code('Core/Entities/ModelVersion.cs', { start: 'public class ModelVersion', title: 'ModelVersion', notes: [
      ['public bool IsActive', 'The model that gives the scores.'],
      ['public double Threshold', 'Saved with the model: one has no meaning without the other.'],
      ['[JsonIgnore]', 'The bytes of the model are never sent in an answer of the API.'],
      ['public byte[] Content', 'The model and its results are in the same row. No file to manage, no risk to lose one of them.']
    ] })
  ],
  questions: [
    ['When does a new model become active?', 'When its precision is at least 93 % and its recall is not more than 2 points below the active model.'],
    ['Where is the trained model saved?', 'In PostgreSQL, as bytes, in the same row as its results and its threshold.'],
    ['An analyst contradicts the history. Who wins?', 'The analyst. The newest decision replaces the historical answer before the training.'],
    ['How is the risk of an account computed?', 'It is the highest risk score of all its transactions, sent or received.']
  ]
};
