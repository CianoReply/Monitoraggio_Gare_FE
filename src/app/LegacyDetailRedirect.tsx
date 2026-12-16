import { Navigate, useParams } from 'react-router-dom';

/** I vecchi link "/oggi/gara/:id" aprono la stessa gara nel tab "Tutte". */
export function LegacyDetailRedirect() {
  const { id = '' } = useParams();
  return <Navigate to={`/tutte/gara/${encodeURIComponent(id)}`} replace />;
}
