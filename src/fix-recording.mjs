const quoted = String.raw`'(?:[^'\\]|\\.)*'`;

export function fixRecording(code) {
  return (
    code
      .replace("from '@playwright/test'", "from 'playwright/test'")
      // codegen은 --save-har를 주면 녹화 응답으로 재생하는 routeFromHAR 줄을 넣음. 재현은 실제 서버로 해야 하므로 지움
      .replace(/^.*page\.routeFromHAR\(.*\n/m, '')
      // replay.mjs가 다른 로그인 번호로 바꿔 끼울 수 있게 QA_AUTH를 먼저 봄
      .replace(/storageState: ('[^']*')/, 'storageState: process.env.QA_AUTH ?? $1')
      // Playwright는 이름을 부분 일치로 찾아서, 재현 중 '제목 없음 2'가 생기면 '제목 없음'이 두 개로 잡힘. 녹화 때 본 이름과 정확히 같은 것만 찾게 함
      .replace(new RegExp(`name: (${quoted}) \\}`, 'g'), 'name: $1, exact: true }')
      .replace(
        new RegExp(`\\.(getByText|getByLabel|getByPlaceholder|getByAltText|getByTitle)\\((${quoted})\\)`, 'g'),
        '.$1($2, { exact: true })',
      )
  );
}
