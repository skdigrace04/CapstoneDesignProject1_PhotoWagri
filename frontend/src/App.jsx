import { useState } from 'react';
import TabBar from './components/TabBar.jsx';
import CalendarPage from './components/CalendarPage.jsx';
import SubPage from './components/SubPage.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import WritePage from './components/WritePage.jsx';

const TAB_LABELS = { dex: '도감', exchange: '교환', my: '마이' };

export default function App() {
  const [screen, setScreen] = useState('title'); // title | signup | login | app
  const [tab, setTab] = useState('calendar');
  const [writeDate, setWriteDate] = useState(null); // 기록하기 화면 (비어 있음)

  const openWrite = (date) => setWriteDate(date ?? new Date());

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
          ) : (
            <div className="empty-tab">{TAB_LABELS[tab]} 탭 (비어 있음)</div>
          )}
        </div>
        {!writeDate && <TabBar tab={tab} onChange={setTab} onWrite={() => openWrite()} />}
      </div>
    </div>
  );
}
