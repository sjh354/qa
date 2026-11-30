import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';

const registry = '.auth/accounts.json';

export const toUrl = (text) => new URL(text.includes('://') ? text : `https://${text}`);

export async function readAccounts() {
  try {
    return JSON.parse(await readFile(registry, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

export async function findAccount(no) {
  return (await readAccounts()).find((a) => String(a.no) === String(no));
}

export function siteState(state, url) {
  const ownCookie = (c) => {
    const domain = c.domain.replace(/^\./, '');
    return url.hostname === domain || url.hostname.endsWith(`.${domain}`);
  };
  return {
    cookies: state.cookies.filter(ownCookie),
    origins: state.origins.filter((o) => o.origin === url.origin),
  };
}

export async function updateState(context, file) {
  const account = (await readAccounts()).find((a) => a.file === file);
  if (!account) return;
  const state = siteState(await context.storageState({ indexedDB: true }), new URL(account.url));
  await writeFile(file, JSON.stringify(state, null, 2), { mode: 0o600 });
}

export async function saveAccount(url, name, state) {
  const accounts = await readAccounts();
  const site = url.host;
  let account = accounts.find((a) => a.site === site && a.name === name);
  if (!account) {
    account = { no: Math.max(0, ...accounts.map((a) => a.no)) + 1, site, name, file: `.auth/${site}/${name}.json` };
    accounts.push(account);
  }
  account.url = url.href;
  account.savedAt = new Date().toISOString();

  await mkdir(`.auth/${site}`, { recursive: true, mode: 0o700 });
  await writeFile(account.file, JSON.stringify(state, null, 2), { mode: 0o600 });
  await chmod(account.file, 0o600);
  await writeFile(registry, JSON.stringify(accounts, null, 2) + '\n', { mode: 0o600 });
  return account;
}

export async function printAccounts() {
  const accounts = await readAccounts();
  if (!accounts.length) {
    console.log('저장된 로그인 없음. 로그인: npm run login <주소> [계정 이름]');
    return;
  }
  console.log('번호  사이트 / 계정 이름  (로그인한 시각)');
  for (const a of accounts) {
    console.log(`${String(a.no).padStart(4)}  ${a.site} / ${a.name}  (${new Date(a.savedAt).toLocaleString('ko-KR')})`);
  }
}
