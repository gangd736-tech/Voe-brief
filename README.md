# 미국장 · VOE 브리핑 (GitHub Pages + Actions 자동 갱신)

매일 한국시간 오전 8시(화~토 08:00 KST)에 GitHub Actions가 미국 주요 지수(S&P 500, NASDAQ, DOW 30), 미국 10년물 국채금리, VOE ETF 시세 및 3개월 종가 흐름을 수집해 `data.json`을 자동으로 업데이트합니다.

## 설정 방법 (3분)

1. **GitHub 저장소 만들기**
   - GitHub에서 새 저장소(Public 권장)를 만들고, 이 압축 파일 안의 모든 파일과 폴더(`.github/` 숨김 폴더 포함)를 업로드합니다.
   - 주의: 웹에서 드래그로 올릴 때 `.github` 숨김 폴더가 빠지지 않도록 주의하거나 Git으로 푸시하세요.

2. **GitHub Pages 켜기 (사이트 공개)**
   - 저장소 상단 **Settings → Pages**로 이동합니다.
   - **Build and deployment → Source**를 `Deploy from a branch`로 두고, Branch를 `main` / `/ (root)`로 선택한 뒤 **Save**를 누릅니다.
   - 1~2분 뒤 상단에 생성되는 `https://<아이디>.github.io/<저장소명>/` 주소로 접속할 수 있습니다.

3. **Actions 쓰기 권한 허용 (자동 갱신용)**
   - 저장소 상단 **Settings → Actions → General**로 이동합니다.
   - 하단 **Workflow permissions**에서 **Read and write permissions**를 선택하고 **Save**를 누릅니다.

4. **바로 테스트하기**
   - 상단 **Actions** 탭 → **Daily US Market & VOE Update** → **Run workflow** 버튼을 누르면 즉시 최신 시세로 `data.json`이 갱신되고 사이트에 반영됩니다.
