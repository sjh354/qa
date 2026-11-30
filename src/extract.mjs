import { existsSync } from 'node:fs';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function extractResponses(dir) {
  const har = JSON.parse(await readFile(`${dir}/network.har`, 'utf8'));
  const latest = new Map();
  for (const e of har.log.entries) {
    const { mimeType = '', text, encoding } = e.response.content ?? {};
    if (!mimeType.includes('json') || !text) continue;
    let body;
    try {
      body = JSON.parse(encoding === 'base64' ? Buffer.from(text, 'base64').toString('utf8') : text);
    } catch {
      continue;
    }
    // 진행 상태를 반복 조회하는 API는 마지막 응답이 결과이므로 같은 요청은 마지막 것만 남김. 쿼리에는 서명·토큰이 붙을 수 있어 뺌
    const url = e.request.url.split('?')[0];
    latest.set(`${e.request.method} ${url}`, { at: e.startedDateTime, method: e.request.method, url, status: e.response.status, body });
  }
  const responses = [...latest.values()].sort((a, b) => a.at.localeCompare(b.at));
  await writeFile(`${dir}/responses.json`, JSON.stringify(responses, null, 2) + '\n', { mode: 0o600 });
  await chmod(`${dir}/responses.json`, 0o600);
  return responses.length;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name] = process.argv.slice(2);
  const dir = `recordings/${name}`;
  if (!name || !existsSync(`${dir}/network.har`)) {
    console.error('사용법: npm run extract <흐름 이름>');
    if (name) console.error(`${dir}/network.har 없음`);
    process.exit(1);
  }
  console.log(`추출: ${dir}/responses.json (JSON 응답 ${await extractResponses(dir)}개)`);
}
