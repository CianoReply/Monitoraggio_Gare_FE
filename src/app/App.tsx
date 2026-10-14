import { Outlet } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader/AppHeader';
import styles from './App.module.css';

export function App() {
  return (
    <div className={styles.app}>
      <AppHeader />
      <main className={`wrap ${styles.page}`}>
        <Outlet />
      </main>
    </div>
  );
}
