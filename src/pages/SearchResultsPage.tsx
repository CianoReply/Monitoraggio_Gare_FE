import { useSearchParams } from 'react-router-dom';

// Segnaposto della fase 1: la schermata completa arriva nella fase 10.
export function SearchResultsPage() {
  const [params] = useSearchParams();
  return (
    <section className="sec">
      <h1>Risultati per “{params.get('q') ?? ''}”</h1>
    </section>
  );
}
