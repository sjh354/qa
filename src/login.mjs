import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod, mkdir, rm, writeFile } from 'node:fs/promises';
import readline from 'node:readline/promises';
import { saveAccount, toUrl } from './auth.mjs';

const [target, name = 'default'] = process.argv.slice(2);
if (!target || !/^[\w-]+$/.test(name)) {
  console.error('사용법: npm run login <주소> [계정 이름(영문·숫자·-·_), 빼면 default]');
  console.error('예: npm run login https://dev.example.com tester');
  process.exit(1);
}
const base = toUrl(target);
const profile = '.auth/login-profile';

await mkdir('.auth', { recursive: true });
await chmod('.auth', 0o700);
await rm(profile, { recursive: true, force: true });
await mkdir(`${profile}/Default`, { recursive: true });
// 세션 쿠키는 '이전 세션 계속' 설정일 때만 브라우저를 닫은 뒤에도 프로필에 남음
await writeFile(`${profile}/Default/Preferences`, JSON.stringify({ session: { restore_on_startup: 1 } }));

// 구글은 자동화 표시(navigator.webdriver)가 있는 브라우저에서 로그인을 막음.
// Playwright로 띄우거나 --remote-debugging-port를 열어도 표시가 켜지므로, 로그인은 일반 실행으로 하고 닫은 뒤 프로필을 읽음
const proc = spawn(
  chromium.executablePath(),
  // Playwright가 켜는 --disable-field-trial-config가 없으면 localStorage를 다른 형식(SQLite)으로 써서 나중에 Playwright가 읽지 못함
  [`--user-data-dir=${profile}`, '--disable-field-trial-config', '--password-store=basic', '--no-first-run', '--no-default-browser-check', base.href],
  { stdio: 'ignore' },
);

let account, saved;
try {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  await rl.question(`열린 브라우저 창에서 ${base.host}에 "${name}" 계정으로 로그인을 마친 뒤 여기서 Enter를 누르세요 (창은 자동으로 닫힘) `);
  rl.close();
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, 'exit');
  }

  const context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true });
  const page = context.pages()[0] ?? (await context.newPage());
  // storageState는 이 실행에서 연 주소의 localStorage·IndexedDB만 읽으므로 서비스 주소를 한 번 엶
  await page.goto(base.href);
  // 서비스가 Firebase처럼 로그인 정보를 IndexedDB에 두는 경우가 있어 함께 저장함
  const state = await context.storageState({ indexedDB: true });
  await context.close();

  const ownCookie = (c) => {
    const domain = c.domain.replace(/^\./, '');
    return base.hostname === domain || base.hostname.endsWith(`.${domain}`);
  };
  saved = {
    cookies: state.cookies.filter(ownCookie),
    origins: state.origins.filter((o) => o.origin === base.origin),
  };
  account = await saveAccount(base, name, saved);
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, 'exit');
  }
  // 로그인에 쓴 프로필에는 구글 계정 쿠키가 들어 있으므로 남기지 않음
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}

console.log(`저장: ${account.no}번 = ${account.site} / ${account.name} (쿠키 ${saved.cookies.length}개, 구글 계정 쿠키는 저장하지 않음)`);
console.log(`녹화: npm run record <흐름 이름> ${account.no}`);
