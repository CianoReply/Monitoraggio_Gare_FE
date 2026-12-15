import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AgentRequestError, askAgent, MSG_UNREACHABLE } from '../api/agent';
import { agentChatReducer, INITIAL_CHAT, isRunning, type AgentChatState } from '../domain/agentSteps';

export interface AgentChat {
  state: AgentChatState;
  running: boolean;
  ask: (question: string) => void;
  stop: () => void;
  reset: () => void;
  select: (id: string) => void;
}

let counter = 0;

export function useAgentChat(): AgentChat {
  const [state, dispatch] = useReducer(agentChatReducer, INITIAL_CHAT);
  const controller = useRef<AbortController | null>(null);
  const current = useRef<string | null>(null);
  const conversation = useRef<string | null>(null);
  conversation.current = state.conversationId;
  const running = isRunning(state);

  useEffect(() => () => controller.current?.abort(), []);

  const ask = useCallback(
    (question: string) => {
      const text = question.trim();
      if (!text || controller.current) return;
      counter += 1;
      const id = `q${Date.now()}-${counter}`;
      const abort = new AbortController();
      controller.current = abort;
      current.current = id;
      dispatch({ type: 'ask', id, question: text, now: Date.now() });
      askAgent(text, conversation.current, {
        signal: abort.signal,
        onEvent: (event) => dispatch({ type: 'event', id, event }),
      })
        .catch((err: unknown) => {
          if (abort.signal.aborted) return;
          dispatch({ type: 'fail', id, message: err instanceof AgentRequestError ? err.message : MSG_UNREACHABLE });
        })
        .finally(() => {
          if (controller.current === abort) {
            controller.current = null;
            current.current = null;
          }
        });
    },
    [],
  );

  const stop = useCallback(() => {
    const id = current.current;
    controller.current?.abort();
    controller.current = null;
    current.current = null;
    if (id) dispatch({ type: 'stop', id });
  }, []);

  const reset = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    current.current = null;
    dispatch({ type: 'reset' });
  }, []);

  const select = useCallback((id: string) => dispatch({ type: 'select', id }), []);

  return { state, running, ask, stop, reset, select };
}
