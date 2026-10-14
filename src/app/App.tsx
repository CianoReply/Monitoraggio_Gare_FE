import { Outlet } from 'react-router-dom';
import styles from './App.module.css';

export function App() {
  return (
    <div className={styles.app}>
      {/* AppHeader arriva nella fase 5 */}
      <main className={`wrap ${styles.page}`}>
        <Outlet />
      </main>
    </div>
  );
}
