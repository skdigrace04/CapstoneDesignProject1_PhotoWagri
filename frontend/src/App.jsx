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
  const [generatedImage, setGeneratedImage] = useState(null);
  const [generating, setGenerating] = useState(false);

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
          {generatedImage ? (
            <div className="character-result">
              <h2>나만의 캐릭터</h2>
              <img
                src={generatedImage}
                alt="AI가 생성한 캐릭터"
                style={{ width: '100%', maxWidth: '320px' }}
              />
              <button onClick={() => setGeneratedImage(null)}>
                캘린더로 돌아가기
              </button>
            </div>
          ) : writeDate ? (
            <WritePage
              date={writeDate}
              onBack={() => setWriteDate(null)}
              onSubmit={async (record) => {
                if (generating) return;

                setGenerating(true);

                try {
                  const formData = new FormData();
                  formData.append('image', record.photos[0]);
                  formData.append('note', record.note);

                  const response = await fetch('/generate_character.php', {
                    method: 'POST',
                    body: formData,
                    credentials: 'include',
                  });

                  const resultText = await response.text();
                  console.log('서버 응답:', resultText);

                  let data;

                  try {
                    data = JSON.parse(resultText);
                  } catch {
                    throw new Error('서버가 JSON이 아닌 응답을 반환했어요. F12 콘솔을 확인해주세요.');
                  }

                  if (!response.ok || !data.success) {
                    throw new Error(
                      data.message || '캐릭터 생성에 실패했습니다.'
                    );
                  }

                  setGeneratedImage(`data:image/png;base64,${data.image}`);
                  setWriteDate(null);
                } catch (error) {
                  alert(error.message || '캐릭터 생성 중 오류가 발생했습니다.');
                } finally {
                  setGenerating(false);
                }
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