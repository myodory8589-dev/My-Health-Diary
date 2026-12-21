# My Health Diary

개인 Google 계정으로 설치하는 한국어 건강 일지입니다. 휴대폰과 PC에서 같은 주소를 열어 수면·컨디션·복약·증상·운동을 기록하고 기간별 요약을 인쇄할 수 있습니다.

**[내 Google Drive에 설치하기](docs/INSTALL.md)** · [알림 설정](docs/CALENDAR.md) · [사용 방법](docs/USER_GUIDE.md)

## 처음 사용하는 분께

1. 개인 계정으로 [빈 Google 시트](https://sheets.new/)를 만듭니다.
2. 확장 프로그램 → Apps Script에서 [소스 파일 3개](src)를 설치하고 `setupDiary`를 실행합니다. 빈 시트에 기록용 탭 6개가 생깁니다.
3. 웹 앱을 본인 실행·나만 접근으로 배포하고 발급받은 주소를 휴대폰과 PC에 저장합니다.
4. 알림을 원하면 개인 배포 주소를 설정하고 `enableCalendar`를 실행합니다. 세부 단계는 [설치 안내](docs/INSTALL.md)를 따르세요.

각 사용자가 **본인 소유 시트와 본인 전용 웹앱**을 만듭니다. 친구에게는 이 [GitHub 저장소](https://github.com/myodory8589-dev/My-Health-Diary)만 보내세요. 실제 일지, 시트 사본, 개인 배포 주소와 설정값은 공유하지 마세요.

## 하루 두 번 Google Calendar 알림

| 한국 시간 | 확인할 내용 | 일정 시작 |
| --- | --- | --- |
| 오전 7시 | 수면과 아침 컨디션 | 07:05 |
| 오후 10시 30분 | 복약 여부와 운동 기록 | 22:35 |

각 일정 5분 전에 Google Calendar 알림이 옵니다. 알림을 눌러 일정 설명의 링크를 열면 내 일지에 접속합니다. 기록 후에도 알림이 유지됩니다. 복약 확인은 추가 복용 지시가 아닙니다.

## 관리와 검증

[개인정보 관리](PRIVACY.md) · [구성과 업데이트](docs/ARCHITECTURE.md) · [저장 구조](docs/DATABASE.md) · [검증표](evaluation/TEST_CASES.md) · [변경 이력](CHANGELOG.md)

Node.js 24에서 `node evaluation/test.cjs Preview.html`을 실행하면 모의 테스트 후 체험판을 생성합니다. 체험판은 새로고침 시 초기화됩니다. 실제 연동은 개인별로 설치 후 확인하세요. 공개 이슈에는 가상 데이터만 사용하세요.
