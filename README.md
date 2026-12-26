# 들락날락

나갈 때 챙긴 물건을 돌아와서 확인하고, 없어지면 **다닌 곳을 되짚어 지도로 찾는** 휴대폰 웹 앱입니다. 설치도 가입도 없습니다.

[앱 열기](https://sjw848.github.io/deullak/) · [시연 영상 37초](https://www.youtube.com/shorts/eB8FcLUHVZ4)

앱은 물건이 지금 어디 있는지 모릅니다. 대신 들른 곳마다 "나올 때 있었나요?"를 묻고, 답할 때마다 찾을 곳을 줄입니다.

## 2분 안에 써 보기

1. **오늘** 화면에서 "다 챙겼어요"를 누릅니다. 지나온 길을 기록할지 한 번 묻습니다. 물건 모양의 빈자리가 남습니다.
2. "돌아왔어요"를 누르고, 하나만 빼고 다시 누릅니다. 남은 칸 하나가 붉어집니다.
3. "지도로 찾기"를 누르고 "예시로 해 보기"를 누릅니다.
4. "있었어요", "없었어요"에 답하면 여섯 곳이 한 곳으로 줄어듭니다.
5. "찾아가기"를 누르면 앱 안에서 걷는 길을 찾습니다.
6. "길찾기 그만"을 누르고 "여기엔 없어요"를 누르면 신고할 때 적을 것과 "분실 신고"가 나옵니다.
7. **오늘** 탭에서 "또 나가기"를 누르고 "내 지역으로"를 누르면 내 지역 날씨로 바뀝니다. 날씨 탭을 누르면 진열장과 AI 추천이 바로 바뀝니다.

## 심사 항목으로 보는 안내

| 항목 | 볼 곳 |
|---|---|
| 독창성 | 두고 온 물건이 그 물건 모양의 빈자리로 남음. 답할 때마다 줄어드는 찾기 지도(`js/hunt.js`) |
| 데이터의 새 쓰임 | AI 추천 답변에서 날씨 이야기를 세어 실시간 날씨와 엮고, 오늘 챙길 물건 하나를 권함(`js/genrank.js`). 순위 화면에는 없는 사실도 찾음: 답변 3,296편 중 잃어버렸을 때 찾는 법을 말한 답은 6편 |
| 사용자와 문제 | 물건을 자주 두고 오는 사람. AI 답변 3,296편 중 잃어버리는 일을 말한 답은 49편 |
| 핵심 기능 | 챙기기 → 밖 → 돌아와서 확인 → 지도로 찾기가 한 번에 이어짐. 다닌 곳에 없으면 주운 물건 검색과 분실 신고(경찰민원24)로 이어지고, 신고할 때 적을 것을 정리해 줌 |
| 디자인 | 현관 진열장 하나가 주인공. 날씨에 따라 배경과 진열장이 바뀜 |
| 검색 노출 | 물건마다 찾는 법 15쪽(`find/`), AI에게 물은 질문마다 세어 본 57쪽(`ask/`). 모두 정적 HTML이고 쪽마다 제목·설명·미리보기 그림이 있음 |
| GenRank 연결 | 숫자 옆마다 원본 카테고리나 질문 페이지 링크와 측정 주차. 새 주차가 나오면 숫자와 페이지를 저절로 다시 만듦 |
| 안정성 | 날씨는 두 번까지 저절로 다시 받음. 지도 그림을 못 받아도 들른 곳과 길은 보임. 규칙 시험 13개 |

## GenRank.com 데이터

출처: [GenRank.com](https://www.genrank.com)

`scripts/genrank.mjs`가 GenRank.com API v2로 들고 다니는 물건 9종류의 AI 답변을 받아 낱말을 셉니다. GitHub Actions가 매주 돌리고, **센 숫자만** `data/genrank.json`에 저장한 뒤 `scripts/pages.mjs`로 물건과 질문 페이지를 다시 만듭니다. 답변 원문은 올리지 않습니다.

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
node scripts/pages.mjs https://내주소/      # 물건별 페이지와 sitemap 다시 만들기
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
