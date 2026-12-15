import { createContext, useContext } from 'react';
import { INITIAL_CHAT, type AgentChatState, type ChatTurn } from '../domain/agentSteps';

export interface AgentChat {
  state: AgentChatState;
  running: boolean;
  ask: (question: string) => void;
  stop: () => void;
  reset: () => void;
  select: (id: string) => void;
}

export const AgentChatContext = createContext<AgentChat | null>(null);

export const CHAT_STORAGE_KEY = 'radar-gare.assistente.v1';
export const MSG_RELOADED = 'Domanda interrotta: la pagina è stata ricaricata prima della risposta.';

export function useAgentChat(): AgentChat {
  const chat = useContext(AgentChatContext);
  if (!chat) throw new Error('useAgentChat va usato dentro AgentChatProvider');
  return chat;
}

export function useAgentRunning(): boolean {
  return useContext(AgentChatContext)?.running ?? false;
}

function settled(turn: ChatTurn): ChatTurn {
  if (turn.status !== 'running') return turn;
  return {
    ...turn,
    status: 'stopped',
    draft: undefined,
    error: MSG_RELOADED,
    timeline: turn.timeline.map((item) => ({ ...item, pending: false })),
  };
}

export function restoreChat(storage: Storage | undefined): AgentChatState {
  try {
    const raw = storage?.getItem(CHAT_STORAGE_KEY);
    if (!raw) return INITIAL_CHAT;
    const saved = JSON.parse(raw) as Partial<AgentChatState>;
    if (!saved || !Array.isArray(saved.turns)) return INITIAL_CHAT;
    return {
      conversationId: typeof saved.conversationId === 'string' ? saved.conversationId : null,
      turns: saved.turns.map(settled),
      selectedId: typeof saved.selectedId === 'string' ? saved.selectedId : null,
      notice: null,
    };
  } catch {
    return INITIAL_CHAT;
  }
}

export function saveChat(storage: Storage | undefined, state: AgentChatState): void {
  try {
    if (!state.turns.length) {
      storage?.removeItem(CHAT_STORAGE_KEY);
      return;
    }
    const { conversationId, turns, selectedId } = state;
    storage?.setItem(CHAT_STORAGE_KEY, JSON.stringify({ conversationId, turns, selectedId }));
  } catch {
    return;
  }
}

export function sessionStore(): Storage | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}
