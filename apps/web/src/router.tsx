import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';

const load = (el: React.ReactNode) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;

function PageFallback() {
  return (
    <div className="page-fallback">
      <span className="spinner" />
    </div>
  );
}

const Movie = lazy(() => import('./pages/Movie').then((m) => ({ default: m.Movie })));
const MyDiary = lazy(() => import('./pages/MyDiary').then((m) => ({ default: m.MyDiary })));
const YourDiary = lazy(() => import('./pages/YourDiary').then((m) => ({ default: m.YourDiary })));
const DiaryWrite = lazy(() => import('./pages/DiaryWrite').then((m) => ({ default: m.DiaryWrite })));
const DiaryView = lazy(() => import('./pages/DiaryView').then((m) => ({ default: m.DiaryView })));
const Recovery = lazy(() => import('./pages/Recovery').then((m) => ({ default: m.Recovery })));
const Archive = lazy(() => import('./pages/Archive').then((m) => ({ default: m.Archive })));
const Crew = lazy(() => import('./pages/Crew').then((m) => ({ default: m.Crew })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/movie', element: load(<Movie />) },
      { path: '/my-diary', element: load(<MyDiary />) },
      { path: '/your-diary', element: load(<YourDiary />) },
      { path: '/your-diary/write', element: load(<DiaryWrite />) },
      { path: '/your-diary/:id', element: load(<DiaryView />) },
      { path: '/recovery', element: load(<Recovery />) },
      { path: '/archive', element: load(<Archive />) },
      { path: '/crew', element: load(<Crew />) },
      { path: '/admin', element: load(<AdminLogin />) },
      { path: '/admin/dashboard', element: load(<AdminDashboard />) },
      { path: '*', element: load(<NotFound />) },
    ],
  },
]);
