import { useEffect, useState } from 'react';
import { GamePlayView } from './components/GamePlayView';
import { ResultSummaryModal } from './components/ResultSummaryModal';
import { StudentRegistrationModal } from './components/StudentRegistrationModal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { QUESTIONS } from './data/questions';
import { applyGasUrlFromQueryParam } from './services/storageService';
import type {
  GameMode,
  GameSubmissionRecord,
  PracticePhaseFilter,
  Question,
  StudentProfile,
} from './types/game';
import { pickPracticeQuestions, pickTestQuestionsStratified } from './utils/questionPicker';

type AppScreen = 'home' | 'playing' | 'summary' | 'teacher';

export function App() {
  useEffect(() => {
    applyGasUrlFromQueryParam();
  }, []);

  const [screen, setScreen] = useState<AppScreen>('home');
  const [student, setStudent] = useState<StudentProfile | undefined>(undefined);
  const [mode, setMode] = useState<GameMode>('practice');
  const [practicePhase, setPracticePhase] = useState<PracticePhaseFilter>('ALL');
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [sessionKey, setSessionKey] = useState(0);

  const [lastRecord, setLastRecord] = useState<GameSubmissionRecord | null>(null);
  const [syncStatus, setSyncStatus] = useState<{ synced: boolean; message?: string }>({
    synced: false,
  });

  const startSession = async (
    profile: StudentProfile,
    selectedMode: GameMode,
    enterFullscreen: boolean,
    selectedPracticePhase: PracticePhaseFilter
  ) => {
    if (enterFullscreen && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Browser may block fullscreen if gesture isn't allowed; proceed gracefully
      }
    }
    const picked =
      selectedMode === 'test'
        ? pickTestQuestionsStratified(QUESTIONS)
        : pickPracticeQuestions(QUESTIONS, selectedPracticePhase);
    setStudent(profile);
    setMode(selectedMode);
    setPracticePhase(selectedPracticePhase);
    setActiveQuestions(picked);
    setSessionKey((k) => k + 1);
    setScreen('playing');
  };

  const handleFinishGame = (
    record: GameSubmissionRecord,
    status: { synced: boolean; message?: string }
  ) => {
    setLastRecord(record);
    setSyncStatus(status);
    setScreen('summary');
  };

  const handlePlayAgain = () => {
    if (!student) {
      setScreen('home');
      return;
    }
    const picked =
      mode === 'test'
        ? pickTestQuestionsStratified(QUESTIONS)
        : pickPracticeQuestions(QUESTIONS, practicePhase);
    setActiveQuestions(picked);
    setSessionKey((k) => k + 1);
    setScreen('playing');
  };

  if (screen === 'teacher') {
    return <TeacherDashboard onBackToHome={() => setScreen('home')} />;
  }

  if (screen === 'playing' && student && activeQuestions.length > 0) {
    return (
      <GamePlayView
        key={sessionKey}
        student={student}
        mode={mode}
        questions={activeQuestions}
        onFinishGame={handleFinishGame}
        onAbortToHome={() => setScreen('home')}
      />
    );
  }

  if (screen === 'summary' && lastRecord) {
    return (
      <ResultSummaryModal
        record={lastRecord}
        questions={activeQuestions}
        syncStatus={syncStatus}
        onUpdateSyncStatus={(synced, message) => setSyncStatus({ synced, message })}
        onPlayAgain={handlePlayAgain}
        onBackToHome={() => setScreen('home')}
      />
    );
  }

  return (
    <StudentRegistrationModal
      initialProfile={student}
      onStartGame={(profile, selectedMode, enterFullscreen, selectedPhase) =>
        void startSession(profile, selectedMode, enterFullscreen, selectedPhase)
      }
      onOpenTeacherDashboard={() => setScreen('teacher')}
    />
  );
}

export default App;
