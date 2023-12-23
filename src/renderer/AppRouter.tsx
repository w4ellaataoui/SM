import { Route, MemoryRouter as Router, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Subjects from './pages/Subjects';
import { createHashHistory } from 'history';
import Layout from './Layout';
// export const history = createHashHistory();
const AppRouter = () => {
  return (
    // history={history}
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home></Home>} />
          <Route path="/subjects" element={<Subjects></Subjects>} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
