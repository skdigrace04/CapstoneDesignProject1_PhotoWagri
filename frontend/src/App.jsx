import { useState, useEffect } from 'react';
import TabBar from './components/TabBar.jsx';
import CalendarPage from './components/CalendarPage.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import WritePage from './components/WritePage.jsx';
import DexPage from './components/DexPage.jsx';
import ExchangePage from './components/ExchangePage.jsx';
import MyPage from './components/MyPage.jsx';
import LoginForm from './components/LoginForm.jsx';
import SignupForm from './components/SignupForm.jsx';
import BirthScreen from './components/BirthScreen.jsx';
import GeneratingScreen from './components/GeneratingScreen.jsx';
import { useAppData } from './state/AppData.jsx';
import { toDateKey } from './data/myCharacters.js';


export default function App() {
  const [screen, setScreen] = useState('title');
  const [tab, setTab] = useState('calendar');
  const [writeDate, setWriteDate] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [generating, setGenerating] = useState(false);
  // 방금 태어난 캐릭터: { image, character, photos[] } → 탄생 화면
  const [birth, setBirth] = useState(null);
  // 생성 중 화면: { photos[] (미리보기 URL), note, status: running|done|failed, message, record, result }
  const [gen, setGen] = useState(null);
  const [dexOpenId, setDexOpenId] = useState(null); // 탄생 화면 '도감 보기' → 도감에서 바로 상세 열기
  const { characters, loadCharacters, clearCharacters } = useAppData();

  // 로그인 상태가 되면 내 캐릭터 목록을 불러온다
  // 로그인 상태가 되면 내 이름도 불러온다 (캘린더 'OO님의 캘린더')
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState('');
  useEffect(() => {
    if (screen !== 'app') return;
    loadCharacters();
    fetch('/session_check.php', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        setUserName(data.username || data.userid || '');
        setUserId(data.userid || '');
      })
      .catch(() => {});
  }, [screen, loadCharacters]);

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

  // 기록하기: 미래 날짜와 이미 캐릭터가 있는 날짜는 막는다 (하루 1개)
  const openWrite = (date) => {
    const target = date ?? new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (target > today && toDateKey(target) !== toDateKey(today)) {
      alert('미래 날짜에는 기록할 수 없어요.');
      return;
    }
    if (characters.some((c) => c.date === toDateKey(target))) {
      alert('이 날짜에는 이미 캐릭터가 있어요. 하루에 하나만 만들 수 있어요.');
      return;
    }
    setWriteDate(target);
  };

  // 아래 탭 누르기: 캐릭터 생성 중이 아니면 어느 화면에서든 바로 그 탭의 첫 화면으로
  // (기록하기·탄생 화면은 닫고, 같은 탭을 다시 눌러도 상세 등 하위 화면에서 첫 화면으로)
  const [tabKey, setTabKey] = useState(0);
  const changeTab = (next) => {
    if (generating) return;
    setWriteDate(null);
    closeBirth();
    setExchangeInit(null);
    setDexOpenId(null);
    setTab(next);
    setTabKey((k) => k + 1);
  };

  // 마이 > 보유자 목록 > 교환 제안 → 교환03(요청 작성)으로 이동
  const proposeExchange = (holding) => {
    setExchangeInit([{ name: 'main' }, { name: 'compose', holding }]);
    setTab('exchange');
  };

  // 캐릭터 만들기: 생성 중 화면을 띄우고 서버에 요청 → 완료(100% 후 탄생 화면) / 실패(실패 카드)
  const startGenerate = async (record) => {
    if (generating) return;
    setGenerating(true);
    setGen((prev) => ({
      photos: prev?.photos ?? record.photos.map((photo) => URL.createObjectURL(photo)),
      note: record.note,
      status: 'running',
      message: '',
      record,
      result: null,
    }));

    try {
      const formData = new FormData();
      record.photos.forEach((photo) => formData.append('image[]', photo)); // 선택한 사진을 모두 전송
      formData.append('note', record.note);
      formData.append(
        'record_date',
        `${writeDate.getFullYear()}-${String(writeDate.getMonth() + 1).padStart(2, '0')}-${String(writeDate.getDate()).padStart(2, '0')}`
      );

      const response = await fetch('/generate_character.php', { method: 'POST', body: formData, credentials: 'include' });
      const resultText = await response.text();
      let data;
      try {
        data = JSON.parse(resultText);
      } catch {
        console.log('서버 응답:', resultText);
        throw new Error('서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || '캐릭터 생성에 실패했습니다.');
      }
      setGen((g) => ({ ...g, status: 'done', result: data }));
      loadCharacters(); // 도감·캘린더에 바로 반영
    } catch (error) {
      setGen((g) => ({ ...g, status: 'failed', message: error.message || '캐릭터 생성 중 오류가 발생했습니다.' }));
    } finally {
      setGenerating(false);
    }
  };

  // 생성 중 화면에서 100% 를 보여준 뒤 → 탄생 화면 (사진 미리보기 URL 은 탄생 화면이 이어서 사용)
  const finishGenerate = () => {
    if (!gen?.result) return;
    setBirth({
      image: `data:image/png;base64,${gen.result.image}`,
      character: gen.result.character ?? null,
      photos: gen.photos,
    });
    setGen(null);
    setWriteDate(null);
  };

  // 실패 후 기록 화면으로 (쓰던 글·사진은 기록 화면에 그대로 있음)
  const closeGenerate = () => {
    gen?.photos.forEach((url) => URL.revokeObjectURL(url));
    setGen(null);
  };

  // 탄생 화면 닫기 (미리보기용 사진 URL 해제)
  const closeBirth = () => {
    birth?.photos.forEach((url) => URL.revokeObjectURL(url));
    setBirth(null);
  };

  const logout = () => {
    fetch('/logout.php', { credentials: 'include' }).catch(() => {}); // 서버 세션도 끝냄 (새로고침해도 로그아웃 상태)
    setWriteDate(null);
    closeBirth();
    clearCharacters();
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
            <SignupForm
              onBack={() => setScreen('title')}
              onSignupComplete={() => setScreen('login')}
            />
          ) : (
            <LoginForm
              onBack={() => setScreen('title')}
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
          {birth ? (
            <BirthScreen
              image={birth.image}
              character={birth.character}
              photos={birth.photos}
              // 획득하기: 캘린더로 (그 날짜 방에 캐릭터가 들어가 있음)
              onAcquire={() => { closeBirth(); changeTab('calendar'); }}
              onOpenDex={() => {
                const id = birth.character?.id ?? null;
                closeBirth();
                changeTab('dex');
                setDexOpenId(id);
              }}
            />
          ) : writeDate ? (
            <WritePage
              date={writeDate}
              submitting={generating}
              onBack={() => setWriteDate(null)}
              onSubmit={startGenerate}
            />
          ) : tab === 'calendar' ? (
            <CalendarPage key={`cal-${tabKey}`} onWrite={openWrite} userName={userName} />
          ) : tab === 'dex' ? (
            <DexPage key={`dex-${tabKey}-${dexOpenId ?? ''}`} openId={dexOpenId} />
          ) : tab === 'exchange' ? (
            <ExchangePage key={`ex-${tabKey}`} initial={exchangeInit} />
          ) : (
            <MyPage
              key={`my-${tabKey}`}
              onGoCalendar={() => changeTab('calendar')}
              onProposeExchange={proposeExchange}
              onLogout={logout}
              userName={userName}
              userId={userId}
            />
          )}
        </div>
        {/* 생성 중 화면: 기록하기 화면 위에 덮음 */}
        {gen && (
          <GeneratingScreen
            photos={gen.photos}
            note={gen.note}
            status={gen.status}
            message={gen.message}
            onFinished={finishGenerate}
            onRetry={() => startGenerate(gen.record)}
            onBack={closeGenerate}
          />
        )}
        {/* 아래 바: 기록하기·탄생 화면(시안이 바 없는 전체 화면)에서는 숨김. 캐릭터 생성 중에는 잠금 */}
        {!writeDate && !birth && (
          <TabBar
            tab={tab}
            disabled={generating}
            onChange={changeTab}
            onWrite={() => {
              if (generating) return;
              closeBirth();
              openWrite();
            }}
          />
        )}
      </div>
    </div>
  );
}