# 들락날락

**오늘 가는 곳에서 두고 오기 쉬운 물건을 미리 알려 주고, 없어지면 다닌 곳을 되짚어 지도로 찾는** 휴대폰 웹 앱입니다. 설치도 가입도 없습니다.

[앱 열기](https://sjw848.github.io/deullak/) · [시연 영상 37초](https://www.youtube.com/shorts/eB8FcLUHVZ4)

**누가, 언제 쓰나:** 지하철로 오가며 이어폰, 보조배터리, 우산을 자주 두고 오는 사람이 아침에 현관을 나서기 전에 엽니다. 저녁에 돌아와 빈자리를 확인하고, 없어진 물건이 있으면 지도를 엽니다.

## GenRank.com 답변에서 찾은 것

2026년 11월 1일부터 12월 20일 주까지, 들고 다니는 물건을 추천한 AI 답변 3,296편을 세었습니다.

- 지하철, 회사, 비행기처럼 **밖에서 쓰는 곳을 말한 답은 1,030편, 그중 잃어버렸을 때 찾는 법도 말한 답은 0편**입니다. 잃어버리는 일까지 말한 답은 32편 있었지만, 어떻게 찾는지는 말하지 않았습니다.
- 보조배터리 답변 174편 중 80편이 비행기 이야기를 합니다. 회사는 11편입니다.
- 선글라스 답변에는 바다·수영장보다 차가 훨씬 많이 나옵니다. 차 232편 중 86편, 바다·수영장 290편 중 16편입니다.
- 이어폰·헤드폰 답변 346편 중 68편이 지하철, 27편이 카페를 말합니다.

그래서 들락날락은 AI 답변이 "여기서 쓰라"고 한 곳을 "여기서 두고 오기 쉬운 곳"으로 바꿔 읽습니다. 꺼내 쓴 곳에 두고 온다고 본 것이며, 분실 통계는 아닙니다. 숫자는 낱말로 세었고, 앱에는 새 주차 숫자가 저절로 들어갑니다.

## 핵심 결과가 만들어지는 길

`GenRank.com API` → `scripts/genrank.mjs`가 답변마다 꺼내 쓰는 곳을 셈 → `data/genrank.json` → `js/use.js`가 물건과 곳을 이음 → 아래 네 곳

| 결과 | 사용자가 고르는 것 | 코드 |
|---|---|---|
| 오늘 확인할 물건 | 오늘 가는 곳, 진열장의 물건 | `watch`, `js/today.js` |
| 챙기라고 권하는 물건 | 가는 곳, 날씨 | `pick`, `js/genrank.js` |
| 지도에서 먼저 찾을 곳 | 찾는 물건, 들른 곳, 대답 | `weight`, `js/hunt.js` |
| 들른 곳 단추의 순서 | 찾는 물건 | `spots`, `js/map.js` |

세는 규칙은 엄격하게 잡았습니다. 질문에 이미 그 곳이 들어 있으면("운전할 때 쓰는 선글라스") 세지 않고, 캔버스의 '버스' 같은 말도 뺍니다. 열 편이 안 되는 이야기로는 권하지 않습니다.

'찾는 법'은 넓게 잡아 셌습니다. 나의 찾기·에어태그·위치 추적 같은 기능, 분실물 센터, 되찾는다는 말까지 넣고, "잃어버려도 부담 없는 제품을 찾는다면"처럼 살 것을 고르는 말만 뺍니다. 규칙은 `scripts/genrank.mjs`에, 확인은 `scripts/test.mjs`에 있습니다.

## 2분 안에 써 보기

1. **오늘** 화면에 "이어폰도 챙길까요?"가 나오면 "올리기"를 누릅니다. 이어폰 이름표가 "지하철 확인"으로 바뀝니다.
2. "오늘 가는 곳"에서 "비행기"를 누릅니다. 이번에는 보조배터리가 나옵니다.
3. "다 챙겼어요"를 누르면 물건 모양의 빈자리가 남고, 내릴 때마다 확인할 물건이 보입니다.
4. "돌아왔어요"를 누르고, 하나만 빼고 다시 누릅니다. 남은 칸 하나가 붉어집니다.
5. **지도** 탭에서 "예시로 이어폰 찾아보기"를 누릅니다. 들른 곳마다 AI 답변 수가 붙고, "있었어요", "없었어요"에 답하면 여섯 곳이 한 곳으로 줄어듭니다.
6. "여기엔 없어요"를 누르면 신고할 때 적을 것과 "분실 신고"가 나옵니다.

## 휴대폰 크기별 화면

폭 320, 390, 430에서 찍은 오늘, 지도, 찾기 화면입니다. 낮은 화면에서는 진열장과 확인 목록을 줄여 출처와 큰 단추가 보이게 했습니다(`css/app.css`의 `max-height` 규칙).

![폭 390](docs/390.jpg)

[폭 320](docs/320.jpg) · [폭 430](docs/430.jpg)

## 자료가 없거나 늦을 때

| 때 | 화면에 나오는 말 | 코드 |
|---|---|---|
| AI 답변 자료가 3초 넘게 걸림 | 자료가 늦어지고 있어요 | `js/genrank.js` |
| 못 받았지만 받아 둔 것이 있음 | 지난번 자료(측정 주)로 보여 드려요, 다시 받기 | `js/genrank.js` |
| 못 받았고 받아 둔 것도 없음 | 자료를 받지 못했어요, 다시 받기 | `js/genrank.js` |
| GenRank.com이 재지 않는 물건 | 머문 시간과 전에 찾은 곳으로만 순서를 정했어요 | `basis`, `js/genrank.js` |
| 고른 곳에 열 편 넘는 물건이 없음 | 지금 진열장에는 없어요 | `js/today.js` |
| 날씨를 못 받음 | 두 번 다시 받아 보고, 직접 고르게 함 | `js/weather.js` |
| 지도 그림을 못 받음 | 들른 곳과 길은 그대로 보이고, 다시 받기 | `js/map.js` |
| 인터넷이 끊김 | 챙기기, 확인, 기록은 그대로 돼요 | `js/main.js` |

## 따로 열리는 주소

- 곳마다 11쪽: [비행기에서 두고 오기 쉬운 물건](https://sjw848.github.io/deullak/place/plane/)
- 물건마다 15쪽: [보조배터리를 잃어버렸을 때 찾는 법](https://sjw848.github.io/deullak/find/battery/)
- AI에게 물은 질문마다 57쪽: [가장 좋은 보조배터리는?](https://sjw848.github.io/deullak/ask/power-banks-ko/)

모두 정적 HTML이고, 쪽마다 제목, 설명, 공유 그림이 있습니다. 숫자 옆에는 GenRank.com의 원본 질문 링크와 측정 주를 적습니다.

## GenRank.com 데이터

출처: [GenRank.com](https://www.genrank.com)

`scripts/genrank.mjs`가 GenRank.com API v2로 들고 다니는 물건 9종류의 AI 답변을 받아 날씨, 분실, 꺼내 쓰는 곳 이야기를 셉니다. GitHub Actions가 매주 돌리고, **센 숫자만** `data/genrank.json`에 저장한 뒤 `scripts/pages.mjs`로 곳, 물건, 질문 페이지를 다시 만듭니다. 답변 원문은 올리지 않습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/categories` | 물건 종류 찾기 |
| `/categories/{key}/questions` | 질문 목록 |
| `/runs` | 측정이 끝난 주 |
| `/questions/{slug}/results` | 주마다 AI 답변 |

API 키는 GitHub Actions의 비밀 값 `GENRANK_API_KEY`로만 읽습니다. 센 숫자가 10편이 안 되면 권하지 않습니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `js/today.js` | 오늘 화면 |
| `js/map.js` | 물건 찾기 지도 화면 |
| `js/use.js` | 물건을 어디서 꺼내 쓰는지. AI 답변 수로 곳과 물건을 이음 |
| `js/genrank.js` | 자료 받기와 출처, 권할 물건 |
| `js/hunt.js` | 들른 곳을 줄이는 셈 |
| `js/trip.js` | 외출 기록 규칙. 외출마다 따로, 찾음은 물건마다 적음 |
| `js/route.js`, `map/road.js` | 폰 안에서 A*로 걷는 길 찾기 |
| `js/shelf.js`, `js/art.js` | 진열장과 물건 그림 |
| `js/weather.js`, `js/scene.js` | 날씨와 날씨 배경 |
| `js/region.js`, `js/place.js` | 전국 167개 시·군 가운데 지금 있는 지역을 폰 안에서 알아내기, 지역 고르기 |
| `js/trail.js` | 지나온 길 기록 |
| `js/photo.js`, `cut/` | 사진 배경 지우기. 처음 쓸 때만 약 19MB를 받음 |
| `js/things.js`, `js/log.js` | 내 물건, 기록 |
| `js/store.js` | 저장 |

## 실행

```bash
python3 -m http.server 8000                 # 앱 열기
node scripts/test.mjs                       # 규칙 시험
node scripts/pages.mjs https://내주소/      # 곳, 물건, 질문 페이지와 sitemap 다시 만들기
GENRANK_API_KEY=발급받은_키 node scripts/genrank.mjs
```

## 할 수 없는 것

- 물건의 지금 위치는 알 수 없습니다. 그런 일에는 스마트태그 같은 기기가 필요합니다.
- 웹 앱이라 화면을 끄거나 다른 앱을 보면 길 기록이 멈춥니다. 그래서 들른 곳을 직접 넣어 찾을 수도 있게 했습니다.
- 걷는 길에서 다리와 지하도는 정확하지 않을 수 있습니다. 직선 6km가 넘으면 찾지 않습니다.

## 개인정보

물건, 사진, 위치, 기록은 쓰는 폰에만 저장합니다. 위치는 허락했을 때만 기록하고 30일 뒤 지웁니다. 날씨는 허락한 사람이 있는 지역을 따라가고, 지역은 폰 안에서 알아냅니다. 날씨 서버에는 지금 있는 자리가 아니라 그 지역 시내 좌표를 보냅니다(지역을 알 수 없는 곳, 예를 들어 외국에서는 10km쯤으로 뭉뚱그린 좌표). 지도를 보거나 길을 찾으면 그 구역의 자료를 아래 서버에서 받으므로, 그 서버는 어느 구역인지 알 수 있습니다.

## 쓴 도구와 출처

- 코드, 그림(SVG), 글, 시연 영상과 음악: Claude로 만들었습니다. 방향과 넣고 뺄 기능은 직접 정했고, 주제와 이름은 Claude가 낸 후보에서 골랐습니다.
- 영상 음악의 악기 소리: FluidR3 GM(MIT)
- 물건 그림과 진열장 구성: 이미지 AI(Gemini)로 뽑은 시안을 바탕으로 코드로 다시 그렸습니다. 뽑은 그림 파일은 쓰지 않았습니다.
- 지도 그림: © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)(ODbL). 움직이는 부분은 Leaflet 1.9.4(BSD-2-Clause, `map/LEAFLET-LICENSE.txt`)
- 길 자료: [OpenFreeMap](https://openfreemap.org) [© OpenMapTiles](https://www.openmaptiles.org/) Data from [OpenStreetMap](https://www.openstreetmap.org/copyright)
- 날씨: [Open-Meteo](https://open-meteo.com/)(CC BY 4.0)
- 지역 경계: 통계청 행정구역 경계 2018([southkorea-maps](https://github.com/southkorea/southkorea-maps))을 시·군으로 합쳐 줄임(`scripts/regions.mjs`). 날씨를 볼 시내 자리는 [GeoNames](https://www.geonames.org/)(CC BY 4.0)와 시청·군청 자리(`scripts/towns.mjs`)
- 배경 지우기: onnxruntime-web(MIT), U²-Net u2netp(Apache-2.0). `cut/LICENSES.txt`
- 글꼴: Pretendard(SIL OFL 1.1)
