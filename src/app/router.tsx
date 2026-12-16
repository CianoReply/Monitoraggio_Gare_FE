// Rotte — HANDOFF.md §5. Il dettaglio "…/gara/:id" è una rotta figlia: la lista resta montata sotto il pannello.
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LegacyDetailRedirect } from './LegacyDetailRedirect';
import { App } from './App';
import { AllTendersPage } from '../pages/AllTendersPage';
import { WatchlistPage } from '../pages/WatchlistPage';
import { HistoryPage } from '../pages/HistoryPage';
import { SearchResultsPage } from '../pages/SearchResultsPage';
import { AssistantPage } from '../pages/AssistantPage';
import { TenderDetailPanel } from '../components/TenderDetailPanel/TenderDetailPanel';

const detail = { path: 'gara/:id', element: <TenderDetailPanel /> };

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/tutte" replace /> },
      { path: 'tutte', element: <AllTendersPage />, children: [detail] },
      { path: 'oggi', element: <Navigate to="/tutte" replace /> },
      { path: 'oggi/gara/:id', element: <LegacyDetailRedirect /> },
      { path: 'osservazione', element: <WatchlistPage view="pipeline" />, children: [detail] },
      { path: 'osservazione/calendario', element: <WatchlistPage view="calendar" />, children: [detail] },
      { path: 'storico', element: <HistoryPage />, children: [detail] },
      { path: 'cerca', element: <SearchResultsPage />, children: [detail] },
      { path: 'assistente', element: <AssistantPage />, children: [detail] },
      { path: '*', element: <Navigate to="/tutte" replace /> },
    ],
  },
]);
