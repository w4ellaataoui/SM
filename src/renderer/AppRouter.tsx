import { Route, MemoryRouter as Router, Routes } from 'react-router-dom';
import Layout from './Layout';
import {
  ActualSurveillance,
  BackupsLists,
  Calendar,
  ClassCalendar,
  Classes,
  Classrooms,
  ExamFiles,
  Home,
  Levels,
  ProfDistribution,
  ProfSummons,
  Professors,
  ProgramClassrooms,
  Subjects,
  Surveillance,
} from './pages';
import { LevelCalendar } from './pages/print/LevelCalendar';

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
          <Route path="/print-calendar" element={<LevelCalendar />} />
          <Route path="/print-class-calendar" element={<ClassCalendar />} />
          <Route path="/print-exam-files" element={<ExamFiles />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
