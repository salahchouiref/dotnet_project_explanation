import { layers, overview, run } from './01-start.js';
import { graphModel, saveRead, simulator } from './02-graph.js';
import { analytics, features } from './03-analysis.js';
import { alerts, postgres } from './04-postgres.js';
import { mlBasics, modelService, training } from './05-ml.js';
import { feedback, investigation, live, tests } from './06-live.js';
import { angularStart, angularViews, behaviorSubject, routesGuards } from './07-angular.js';
import { graphDrawing, investigationViews } from './08-investigation-ui.js';
import { caseViews, modelView } from './09-cases-model-ui.js';

/** The lessons, in the order of reading. A new session adds its lesson here. */
export const lessons = [
  overview, run,
  layers, graphModel, saveRead,
  simulator,
  analytics, features,
  postgres, alerts,
  mlBasics, training, modelService,
  live, feedback,
  investigation,
  tests,
  angularStart, behaviorSubject, routesGuards, angularViews,
  investigationViews, graphDrawing,
  caseViews, modelView
];

/** The steps of the project, with their lessons. */
export const steps = [...new Set(lessons.map(lesson => lesson.step))]
  .map(name => ({ name, lessons: lessons.filter(lesson => lesson.step === name) }));
