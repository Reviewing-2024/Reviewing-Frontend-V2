import { useEffect, useState } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';

// 현재 테마는 index.html의 인라인 스크립트가 렌더 전에 <html data-theme>에 미리 정해 둔다.
// (저장된 값 → 없으면 OS 설정 순서) 여기서는 그 값을 초기값으로 읽기만 한다.
const getInitialTheme = () =>
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

const ThemeToggle = () => {
  const [theme, setTheme] = useState(getInitialTheme);

  // 상태가 바뀌면 <html data-theme>에 반영 → CSS 변수([data-theme="dark"])가 전환된다.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // 사용자가 직접 눌렀을 때만 저장한다.
  // 첫 렌더에 저장하면 OS 설정에서 온 값이 고정되어, 이후 OS 테마를 바꿔도 따라가지 않게 된다.
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // 저장이 막힌 환경(일부 시크릿 모드 등)에서는 이번 방문 동안만 유지
    }
  };

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
      aria-pressed={isDark}
      title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
    >
      {isDark ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
