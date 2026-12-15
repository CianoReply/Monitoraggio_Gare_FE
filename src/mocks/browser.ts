import { setupWorker } from 'msw/browser';
import { agentHandlers } from './agent';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers, ...agentHandlers);
