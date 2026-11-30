import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { findAccount, printAccounts, toUrl } from './auth.mjs';
import { extractResponses } from './extract.mjs';
import { fixRecording } from './fix-recording.mjs';

const [name, target, start] = process.argv.slice(2);
if (!name || !/^[\w-]+$/.test(name) || !target) {
  console.error('사용법: npm run record <흐름 이름(영문·숫자·-·_)> <로그인 번호 | 주소> [시작 주소 또는 /경로]');
  console.error('예: npm run record search 1');
  console.error('    npm run record search 1 /settings');
  console.error('    npm run record home https://dev.example.com   (로그인 없이)\n');
  await printAccounts();
  process.exit(1);
}

let account;
if (/^\d+$/.test(target)) {
  account = await findAccount(target);
  if (!account) {
    console.error(`${target}번 로그인이 없음\n`);
    await printAccounts();
    process.exit(1);
  }
}
const base = account ? new URL(account.url) : toUrl(target);
const url = start ? (start.startsWith('/') ? new URL(start, base) : toUrl(start)) : base;

const dir = `recordings/${name}`;
const spec = `${dir}/flow.spec.mjs`;
const har = `${dir}/network.har`;
await mkdir(dir, { recursive: true });

const args = ['playwright', 'codegen', '--target', 'playwright-test', '-o', spec, '--save-har', har];
if (account) args.push('--load-storage', account.file);
args.push(url.href);
console.log(account ? `${account.no}번(${account.site} / ${account.name})으로 녹화 시작: ${url.href}` : `로그인 없이 녹화 시작: ${url.href}`);

const { status } = spawnSync('npx', args, { stdio: 'inherit' });
if (!existsSync(spec)) {
  console.error('녹화된 코드가 없음');
  process.exit(status || 1);
}

await writeFile(spec, fixRecording(await readFile(spec, 'utf8')));
if (existsSync(har)) await chmod(har, 0o600);

console.log(`저장: ${spec}, ${har}`);
if (existsSync(har)) console.log(`추출: ${dir}/responses.json (JSON 응답 ${await extractResponses(dir)}개)`);
console.log(`재현: npm run replay ${name}`);
