# Fate/Grand Fake

Windows 포터블은 [Releases](https://github.com/aedik95/fate-grand-fake/releases)에서 받으세요. [브라우저에서 페토체스 (가명) 열기](https://fate-grand-fake-match.onrender.com/chess)

## 매칭 서버

`npm start`로 게임과 매칭 API를 함께 시작합니다. 기본 포트는 8787입니다. 운영 환경에서는 `PORT`와 HTTPS를 제공하는 호스트를 사용합니다. Render에서 이 저장소의 Blueprint를 연결하면 `render.yaml`에 따라 웹 서비스가 생성됩니다. `/health`에서 버전을 확인할 수 있습니다.

최대 8명이 같은 경기로 매칭됩니다. 대기 시간이 지나면 빈 자리는 AI가 맡습니다. 서버가 편성, 상점, 전투와 보상을 계산합니다. 경기는 실행 중인 서버의 메모리에 유지됩니다. 진행 중인 경기가 있다면 서버 업데이트 이후 새로 매칭합니다.

## 포터블 업데이트

`public/matchmaking.json`과 저장소 변수 `MATCH_URL`에 매칭 서비스의 HTTPS 주소를 지정합니다. 플레이어는 Windows와 모바일 양쪽에서 멀티 → 자동 매칭을 누르면 같은 대기열에 입장합니다.

배포본을 갱신하고 같은 커밋을 매칭 서버에 배포하세요. `v3.50` 같은 버전 태그를 푸시하면 GitHub Actions가 공개용 ZIP을 Releases에 올립니다. 새 태그와 매칭 서버의 `/health` 버전은 `data.json`의 게임 버전과 일치해야 합니다.

업데이트 기능을 포함한 포터블은 다음 실행에 새 파일을 자동 적용합니다. 다운로드한 ZIP의 SHA-256을 GitHub 릴리스의 값과 비교합니다. 진행 기록은 설치 폴더의 SaveData에 별도로 저장됩니다.

공개본의 스토리는 특이점 F 후유키까지 열려 있습니다.
