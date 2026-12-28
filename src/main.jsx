import './data/code-colours.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ApiPage from './pages/ApiPage.jsx';
import CodePage from './pages/CodePage.jsx';
import HomePage from './pages/HomePage.jsx';
import LessonPage from './pages/LessonPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';

createRoot(document.getElementById('root')).render(
  <HashRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="lesson/:id" element={<LessonPage />} />
        <Route path="code/*" element={<CodePage />} />
        <Route path="api" element={<ApiPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="*" element={<HomePage />} />
      </Route>
    </Routes>
  </HashRouter>
);
