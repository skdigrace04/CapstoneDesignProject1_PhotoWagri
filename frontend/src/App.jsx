import { useState } from 'react';
import TabBar from './components/TabBar.jsx';
import CalendarPage from './components/CalendarPage.jsx';
import SubPage from './components/SubPage.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import WritePage from './components/WritePage.jsx';
import DexPage from './components/DexPage.jsx';
import ExchangePage from './components/ExchangePage.jsx';
import MyPage from './components/MyPage.jsx';

export default function App() {
  const [screen, setScreen] = useState('title'); // title | signup | login | app
  const [tab, setTab] = useState('calendar');
  const [writeDate, setWriteDate] = useState(null); // 기록하기 화면 (비어 있음)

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

  if (screen !== 'app') {
    return (
      <div className="stage">
        <div className="phone">
          {screen === 'title' ? (
            <TitleScreen onStart={() => setScreen('signup')} onLogin={() => setScreen('login')} />
          ) : (
            // 회원가입/로그인은 세부 미작성 — 임시로 완료 버튼만 둔다
            <SubPage title={screen === 'signup' ? '회원가입' : '로그인'} onBack={() => setScreen('title')}>
              <div>
                (준비 중)
                <br />
                <button className="title-btn temp-done" onClick={() => setScreen('app')}>완료</button>
              </div>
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
                // TODO: 캐릭터 생성 API 연동 (AI 분석 → 캐릭터 상세)
                console.log('기록 제출', record);
                alert('캐릭터 생성은 아직 준비 중이에요.');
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
        {!writeDate && <TabBar tab={tab} onChange={changeTab} onWrite={() => openWrite()} />}
      </div>
    </div>
  );
}
