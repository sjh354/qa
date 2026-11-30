import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { findAccount, printAccounts } from './auth.mjs';

const [name, no, ...rest] = process.argv.slice(2);
const spec = `recordings/${name}/flow.spec.mjs`;
if (!name || !existsSync(spec)) {
  console.error('사용법: npm run replay <흐름 이름> [로그인 번호, 빼면 녹화 때 계정]');
  if (name) console.error(`${spec} 없음`);
  process.exit(1);
}

const env = { ...process.env };
if (no) {
  const account = await findAccount(no);
  if (!account) {
    console.error(`${no}번 로그인이 없음\n`);
    await printAccounts();
    process.exit(1);
  }
  const recorded = (await readFile(spec, 'utf8')).match(/'\.auth\/([^/']+)\//)?.[1];
  if (recorded && recorded !== account.site) {
    console.error(`이 흐름은 ${recorded}에서 녹화했는데 ${no}번은 ${account.site} 로그인임`);
    process.exit(1);
  }
  env.QA_AUTH = account.file;
  console.log(`${account.no}번(${account.site} / ${account.name})으로 재현`);
}

const { status } = spawnSync('npx', ['playwright', 'test', spec, '--headed', ...rest], { stdio: 'inherit', env });
process.exit(status ?? 1);
