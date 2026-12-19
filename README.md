# My Health Diary

휴대폰과 PC에서 같은 개인 웹앱을 열어 날짜별 건강 기록을 입력하고 진료용 요약을 인쇄합니다. 한 사람이 자기 Google 계정으로 설치해 사용하는 한국어 앱입니다.

| 목적 | 사용하는 곳 |
| --- | --- |
| 수면, 복약, 운동, 증상, 저녁 컨디션 입력 및 수정 | 본인만 접근하는 Apps Script 웹앱 |
| 기록 저장과 백업 | 본인 소유의 비공개 Google Sheets |
| 매일 07:00 및 22:30 기록 확인 | 본인 Google Calendar의 전용 달력 |
| 구성 검토, 오류 수정, 변경 이력 | 이 GitHub 저장소 |

## 처음 사용할 때

1. [개인정보 보호](PRIVACY.md)와 [설치 안내](docs/INSTALL.md)를 따라 개인 시트 사본에 [소스 파일 3개](src)를 설치합니다.
2. 나만 접근하도록 배포하고 휴대폰 홈 화면과 PC 즐겨찾기에 같은 웹앱 주소를 추가합니다.
3. [사용 안내](docs/USER_GUIDE.md)에 따라 가상 기록을 저장하고 다른 기기에서 새로고침해 확인합니다.
4. [캘린더 연결](docs/CALENDAR.md)을 따라 본인 계정에서 connectCalendar_를 실행합니다. 다른 사용자도 각자 설치합니다.

## 수정하고 배포할 때

[웹앱 구성과 유지보수](docs/ARCHITECTURE.md) · [저장 구조](docs/DATABASE.md) · [검증표](evaluation/TEST_CASES.md) · [변경 이력](CHANGELOG.md) · [4주 평가](evaluation/EFFECTIVENESS.md)

Node.js 24에서 `node evaluation/test.cjs Preview.html`을 실행하면 모의 테스트 후 브라우저 체험판을 생성합니다. 체험판은 새로고침 시 초기화됩니다. 실제 계정 연동은 배포 후 개별 검증이 필요합니다.

공개 이슈에는 가상 데이터로 재현 절차만 남기세요. 앱은 진단이나 처방 변경을 제안하지 않습니다.
