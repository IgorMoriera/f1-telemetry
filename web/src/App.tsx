import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import Home from './pages/Home';

// Heavy pages (DuckDB, charts) are code-split so the home page stays small.
const News = lazy(() => import('./pages/News'));
const Stats = lazy(() => import('./pages/stats/Stats'));
const Analysis = lazy(() => import('./pages/Analysis'));
const Compare = lazy(() => import('./pages/Compare'));
const Teams = lazy(() => import('./pages/Teams'));
const Races = lazy(() => import('./pages/Races'));
const Circuits = lazy(() => import('./pages/Circuits'));
const Fia = lazy(() => import('./pages/Fia'));
const Rules = lazy(() => import('./pages/Rules'));
const CarBlueprint = lazy(() => import('./pages/CarBlueprint'));
const History = lazy(() => import('./pages/History'));
const QueryLab = lazy(() => import('./pages/QueryLab'));
const Learn = lazy(() => import('./pages/Learn'));
const LearnArticle = lazy(() => import('./pages/LearnArticle'));
const DataPage = lazy(() => import('./pages/DataPage'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="news" element={<News />} />
          <Route path="stats" element={<Stats />} />
          <Route path="stats/:section" element={<Stats />} />
          <Route path="analysis" element={<Analysis />} />
          <Route path="compare" element={<Compare />} />
          <Route path="teams" element={<Teams />} />
          <Route path="races" element={<Races />} />
          <Route path="races/:year/:round" element={<Races />} />
          <Route path="circuits" element={<Circuits />} />
          <Route path="circuits/:id" element={<Circuits />} />
          <Route path="fia" element={<Fia />} />
          <Route path="rules" element={<Rules />} />
          <Route path="rules/car" element={<CarBlueprint />} />
          <Route path="history" element={<History />} />
          <Route path="query" element={<QueryLab />} />
          <Route path="learn" element={<Learn />} />
          <Route path="learn/:slug" element={<LearnArticle />} />
          <Route path="data" element={<DataPage />} />
          <Route path="about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
