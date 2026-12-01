import { AppShell } from './ui/AppShell/AppShell';
import { Footer } from './ui/Footer/Footer';
import { Header } from './ui/Header/Header';

export function App() {
  return (
    <AppShell header={<Header variant="light" step={0} />} footer={<Footer />}>
      <h1 className="h1">MallWisp</h1>
    </AppShell>
  );
}
