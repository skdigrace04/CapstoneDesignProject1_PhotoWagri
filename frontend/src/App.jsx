import { useState, useEffect } from 'react';
import TabBar from './components/TabBar.jsx';
import CalendarPage from './components/CalendarPage.jsx';
import SubPage from './components/SubPage.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import WritePage from './components/WritePage.jsx';
import LoginForm from './components/LoginForm.jsx';
import SignupForm from './components/SignupForm.jsx';

const TAB_LABELS = { dex: '도감', exchange: '교환', my: '마이' };

export default function App() {
  const [screen, setScreen] = useState('title');
  const [tab, setTab] = useState('calendar');
  const [writeDate, setWriteDate] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch('/session_check.php', {
          credentials: 'include',
        });

        const data = await response.json();

        if (response.ok && data.loggedIn) {
          setScreen('app');
        } else {
          setScreen('title');
        }
      } catch (error) {
        setScreen('title');
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  const openWrite = (date) => setWriteDate(date ?? new Date());

  if (checkingSession) {
    return <div className="stage">로그인 상태 확인 중...</div>;
  }

  if (screen !== 'app') {
    return (
      <div className="stage">
        <div className="phone">
          {screen === 'title' ? (
            <TitleScreen
              onStart={() => setScreen('signup')}
              onLogin={() => setScreen('login')}
            />
          ) : screen === 'signup' ? (
            <SubPage title="회원가입" onBack={() => setScreen('title')}>
              <SignupForm
                onSignupComplete={() => setScreen('login')}
              />
            </SubPage>
          ) : (
            <SubPage title="로그인" onBack={() => setScreen('title')}>
              <LoginForm
                onSignup={() => setScreen('signup')}
                onLoginSuccess={() => setScreen('app')}
              />
            </SubPage>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="phone">
        <div className="phone-body">
          {writeDate ? (
            <WritePage
              date={writeDate}
              onBack={() => setWriteDate(null)}
              onSubmit={(record) => {
                console.log('기록 제출', record);
                alert('캐릭터 생성은 아직 준비 중이에요.');
              }}
            />
          ) : tab === 'calendar' ? (
            <CalendarPage onWrite={openWrite} />
          ) : (
            <div className="empty-tab">{TAB_LABELS[tab]} 탭 (비어 있음)</div>
          )}
        </div>
        {!writeDate && (
          <TabBar
            tab={tab}
            onChange={setTab}
            onWrite={() => openWrite()}
          />
        )}
      </div>
    </div>
  );
}