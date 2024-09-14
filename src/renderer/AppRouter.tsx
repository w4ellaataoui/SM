import { Route, MemoryRouter as Router, Routes } from 'react-router-dom';
import Layout from './Layout';
import {
  ActualSurveillance,
  Calendar,
  Classes,
  Classrooms,
  Home,
  Levels,
  ProfDistribution,
  Professors,
  ProfSummons,
  ProgramClassrooms,
  Subjects,
  Surveillance,
} from './pages';
import { BackupsLists } from './pages/print/BackupsLists';
import { ClassCalendar } from './pages/print/ClassCalendar';

const AppRouter = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          {/* general data */}
          <Route path="/levels" element={<Levels />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/professors" element={<Professors />} />
          <Route path="/classrooms" element={<Classrooms />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/prof-distribution" element={<ProfDistribution />} />
          <Route path="/calendar" element={<Calendar />} />
          {/* program semaine bloqué */}
          <Route path="/surveillance" element={<Surveillance />} />
          <Route path="/program-classrooms" element={<ProgramClassrooms />} />
          {/* print*/}
          <Route path="/print-prof-summons" element={<ProfSummons />} />
          <Route
            path="/print-actual-surveillance"
            element={<ActualSurveillance />}
          />
          <Route path="/print-backup-lists" element={<BackupsLists />} />
          <Route path="/print-class-calendar" element={<ClassCalendar />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
