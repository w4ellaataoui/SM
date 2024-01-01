import { Route, MemoryRouter as Router, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Subjects from './pages/Subjects';
import Layout from './Layout';
import Levels from './pages/Levels';
import Professors from './pages/Professors';
import Classes from './pages/Classes';
const AppRouter = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/levels" element={<Levels/>} />
          <Route path="/subjects" element={<Subjects/>} />
          <Route path="/professors" element={<Professors/>} />
          <Route path="/classes" element={<Classes/>} />

        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
