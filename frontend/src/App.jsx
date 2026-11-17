import { useState, useEffect } from 'react';
import TabBar from './components/TabBar.jsx';
import CalendarPage from './components/CalendarPage.jsx';
import SubPage from './components/SubPage.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import WritePage from './components/WritePage.jsx';
import DexPage from './components/DexPage.jsx';
import ExchangePage from './components/ExchangePage.jsx';
import MyPage from './components/MyPage.jsx';
import LoginForm from './components/LoginForm.jsx';
import SignupForm from './components/SignupForm.jsx';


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

  const [exchangeInit, setExchangeInit] = useState(null); // 다른 탭에서 교환 화면으로 바로 진입할 때

  const openWrite = (date) => setWriteDate(date ?? new Date());

  const changeTab = (next) => {
    setExchangeInit(null);
    setTab(next);
  };

  // 마이 > 보유자 목록 > 교환 제안 → 교환03(요청 작성)으로 이동
  const proposeExchange = (holding) => {
    setExchangeInit([{ name: 'main' }, { name: 'compose', holding }]);
    setTab('exchange');
  };

  const logout = () => {
    setWriteDate(null);
    setTab('calendar');
    setScreen('title');
  };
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
            <LoginForm
              onSignup={() => setScreen('signup')}
              onLoginSuccess={() => setScreen('app')}
            />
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

                  // 선택한 사진을 모두 전송
                  record.photos.forEach((photo) => {
                    formData.append('image[]', photo);
                  });

                  formData.append('note', record.note);

                  formData.append(
                    'record_date',
                    `${writeDate.getFullYear()}-${String(writeDate.getMonth() + 1).padStart(2, '0')}-${String(writeDate.getDate()).padStart(2, '0')}`
                  );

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
          ) : tab === 'dex' ? (
            <DexPage />
          ) : tab === 'exchange' ? (
            <ExchangePage initial={exchangeInit} />
          ) : (
            <MyPage
              onGoCalendar={() => changeTab('calendar')}
              onProposeExchange={proposeExchange}
              onLogout={logout}
            />
          )}
        </div>
        {!writeDate && (
          <TabBar
            tab={tab}
            onChange={changeTab}
            onWrite={() => openWrite()}
            />
          )}
      </div>
    </div>
  );
}