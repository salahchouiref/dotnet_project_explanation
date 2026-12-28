import { code, defense, figure, h, list, p, table, terminal, tip, warning } from './blocks.js';

export const postgres = {
  id: 'postgres', step: 'S05 · Alerts and cases', title: 'PostgreSQL with EF Core', minutes: 11,
  goal: 'Explain the DbContext, the generic repository and the unit of work.',
  blocks: [
    p('The work of the analysts is saved in PostgreSQL, with **Entity Framework Core**. The code follows the class exercise: `DbContext`, `IGenericRepository<T>`, `IUnitOfWork`.'),
    figure('tables', 'The five tables. Click a table to see its columns.'),
    table(['Table', 'Content'],
      ['`Alerts`', 'A suspicious transaction to check. One at most for each transaction'],
      ['`Cases`', 'The investigation of one account'],
      ['`Notes`', 'What an analyst writes in a case'],
      ['`Decisions`', 'Fraud or legit, for one transaction. The model learns from them'],
      ['`Models`', 'The trained models with their results']),
    h('The entities'),
    p('An **entity** is a C# class that becomes a table. Each property becomes a column.'),
    code('Core/Entities/EntityBase.cs', { start: 'public class EntityBase', title: 'EntityBase', notes: [
      ['public int Id', 'EF Core sees the name `Id` and makes it the primary key. PostgreSQL gives the number.']
    ] }),
    code('Core/Entities/FraudCase.cs', { start: 'public class FraudCase', title: 'FraudCase', notes: [
      ['public string AccountId', 'The id of an account **in Neo4j**. It is a simple text: a foreign key cannot go to another database.'],
      ['public string? Resolution', '`?` = the column can be empty. It is written when the case is closed.'],
      ['public List<Alert> Alerts', 'A case has many alerts. EF Core understands it and creates the foreign key `FraudCaseId` in the table `Alerts`.']
    ] }),
    h('The DbContext'),
    code('Infrastructure/Data/FraudDbContext.cs', { start: 'public class FraudDbContext', title: 'FraudDbContext', notes: [
      ['public DbSet<Alert> Alerts', 'One `DbSet` for each table.'],
      ['HasIndex(alert => alert.TransactionId).IsUnique()', 'The database itself refuses two alerts for the same transaction.'],
      ['HasConversion<string>()', 'Saves "Open" and not 0. The table is easy to read, and the order of the enum can change.'],
      ['AutoInclude()', 'Loads a case always with its alerts, notes and decisions. Without it, the lists would be empty.']
    ] }),
    h('The generic repository'),
    p('The same code for every table. `T` is replaced by the entity: `GenericRepository<Alert>`, `GenericRepository<FraudCase>`...'),
    code('Infrastructure/Data/GenericRepository.cs', { start: 'public class GenericRepository<T>', title: 'GenericRepository', notes: [
      ['where T : EntityBase', 'T must be one of our entities, so we know that it has an `Id`.'],
      ['Expression<Func<T, bool>>? filter', 'The filter is an **expression**: EF Core reads it and translates it into a SQL `WHERE`. Only the useful rows leave the database.'],
      ['CountAsync', 'Becomes `SELECT COUNT(*)`: nothing is loaded.'],
      ['_table.Add(entity)', 'Only remembers the object. Nothing is written before `SaveAsync()`.']
    ] }),
    tip('There is no `Update`: EF Core watches the objects it loaded, and sees by itself what changed. There is no `Delete`: we keep the history.'),
    h('The unit of work'),
    code('Infrastructure/Data/UnitOfWork.cs', { start: 'public class UnitOfWork', title: 'UnitOfWork', notes: [
      ['private readonly FraudDbContext _context', 'One `DbContext` for the whole request.'],
      ['new GenericRepository<Alert>(context)', 'All the repositories receive **the same** context.'],
      ['SaveChangesAsync()', 'Saves all the changes of all the repositories in one SQL transaction: everything, or nothing.'],
      ['CanConnectAsync()', 'Used by `GET /api/health`.']
    ] }),
    defense('"Dismissing an alert changes the alert and adds a decision. With the unit of work, both are saved together, or none. The data cannot be half saved."'),
    h('The migrations'),
    p('A **migration** is a C# file that describes a change of the tables. `Up` applies it, `Down` cancels it. The project has two: `InitialCreate` (alerts, cases, notes, decisions) and `AddModels`.'),
    code('Infrastructure/Data/Migrations/20261226161546_AddModels.cs', { start: 'protected override void Up', title: 'A migration, written by EF Core', notes: [
      ['CreateTable(', 'EF Core compared the entities with the last migration, and saw that the table `Models` was missing.'],
      ['Content = table.Column<byte[]>', 'The trained model itself is saved in the table, as bytes.']
    ] }),
    p('To change a table: change the entity, then create a migration. The API applies it when it starts.'),
    terminal('dotnet ef migrations add NameOfTheChange --project backend/Infrastructure --startup-project backend/Web --output-dir Data/Migrations')
  ],
  questions: [
    ['What is the role of the unit of work?', 'It gives all the repositories with the same DbContext, and one SaveAsync. An action that changes several tables is saved completely or not at all.'],
    ['Why a generic repository?', 'Reading, counting and adding are the same for every table. We write the code once.'],
    ['Why Expression<Func<T,bool>> and not Func<T,bool>?', 'EF Core can read an expression and translate it into SQL. With a simple Func, all the rows would be loaded in memory before the filter.'],
    ['What is a migration?', 'A versioned description of a change of the tables. Everybody gets the same database by applying them in order.'],
    ['Why is there no Update method?', 'EF Core tracks the objects it loaded. We change a property, call SaveAsync, and it writes the UPDATE.']
  ]
};

export const alerts = {
  id: 'alerts-cases', step: 'S05 · Alerts and cases', title: 'Alerts, cases and decisions', minutes: 10,
  goal: 'Tell the story of an alert, from its creation to the closed case.',
  blocks: [
    figure('alertFlow', 'The states of an alert. Click a step.'),
    list(
      'An alert starts as **New**.',
      'The analyst **dismisses** it (false alarm), or opens a **case**.',
      'In a case, the analyst writes notes and says "fraud" or "legit" for each transaction.',
      'The case is **closed** with a conclusion.'),
    h('Dismiss an alert'),
    code('Web/Controllers/AlertsController.cs', { start: 'public async Task<ActionResult<Alert>> Dismiss', title: 'POST /api/alerts/{id}/dismiss', notes: [
      ['GetByIdAsync(id)', 'Loads the alert. From now on, EF Core watches this object.'],
      ['alert.Status != AlertStatus.New', 'An alert already treated cannot be dismissed: 409.'],
      ['alert.Status = AlertStatus.Dismissed', 'A simple change of the object. No SQL yet.'],
      ['Decisions.Insert(new Decision', 'A false alarm is also an answer: "this transaction is legit". The model will learn from it.'],
      ['_unitOfWork.SaveAsync()', 'The alert **and** the decision are saved in the same SQL transaction.'],
      ['SetAnalystLabelAsync', 'Then the answer is written on the transaction in Neo4j.']
    ] }),
    h('Open a case'),
    code('Web/Controllers/AlertsController.cs', { start: 'public async Task<ActionResult<FraudCase>> OpenCase', title: 'POST /api/alerts/{id}/case', notes: [
      ['c.AccountId == alert.SenderId && c.Status == CaseStatus.Open', 'Is there already an open case for this account?'],
      ['if (fraudCase == null)', 'No: create it. Yes: the alert joins it. Twenty alerts on the same account give one case, not twenty.'],
      ['fraudCase.Alerts.Add(alert)', 'EF Core fills the foreign key `FraudCaseId` by itself.'],
      ['request.Comment != null', 'The comment becomes the first note of the case.']
    ] }),
    h('Decide: fraud or legit'),
    code('Web/Controllers/CasesController.cs', { start: 'public async Task<ActionResult<FraudCase>> Decide', title: 'POST /api/cases/{id}/decisions', notes: [
      ['CaseStatus.Closed', 'A closed case does not change any more.'],
      ['TransactionExistsAsync', 'PostgreSQL cannot check an id of Neo4j, so the code does it.'],
      ['request.IsFraud!.Value', '`IsFraud` is a `bool?` with `[Required]`. A simple `bool` would become `false` when the field is forgotten, and a fraud would be saved as legit.'],
      ['fraudCase.Decisions.Add', 'To correct a decision, the analyst adds a new one. The newest counts, the old ones stay as history.'],
      ['SetAnalystLabelAsync', 'The label "Fraud" or "Legit" in Neo4j.']
    ] }),
    warning('Two databases cannot share one transaction. PostgreSQL is saved **first**, because it is the reference. If Neo4j fails just after, the decision is not lost: the training reads PostgreSQL.'),
    h('Try it in Swagger'),
    list(
      '`POST /api/alerts` with `TX-0060000`.',
      '`POST /api/alerts/{id}/case` with your name.',
      '`POST /api/cases/{id}/decisions`, then look at `analystLabel` with `GET /api/transactions/TX-0060000`.',
      '`POST /api/cases/{id}/close` with a conclusion.')
  ],
  questions: [
    ['What happens when an analyst dismisses an alert?', 'The alert becomes Dismissed, a "legit" decision is saved in the same SQL transaction, and the label is written on the transaction in Neo4j.'],
    ['Why is IsFraud a bool? in the request?', 'With a simple bool, a forgotten field would be read as false, so "legit". With bool? and [Required], the API answers 400.'],
    ['How do you correct a wrong decision?', 'Add a new one. The newest counts, and the old ones stay as history.'],
    ['What if PostgreSQL works and Neo4j fails?', 'The decision is in PostgreSQL, which is the reference and is read by the training. Only the label on the graph is missing.']
  ]
};
