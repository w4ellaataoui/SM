import { Route, MemoryRouter as Router, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Subjects from './pages/Subjects';
import Layout from './Layout';
const AppRouter = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/subjects" element={<Subjects></Subjects>} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
