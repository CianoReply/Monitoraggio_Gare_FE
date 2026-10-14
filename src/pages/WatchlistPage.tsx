// Segnaposto della fase 1: la schermata completa arriva nella fase 7.
export function WatchlistPage({ view }: { view: 'pipeline' | 'calendar' }) {
  return (
    <section className="sec">
      <h1>Gare in osservazione</h1>
      <p>{view === 'pipeline' ? 'Pipeline' : 'Calendario scadenze'}</p>
    </section>
  );
}
