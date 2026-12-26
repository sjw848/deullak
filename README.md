# 들락날락

나갈 때 챙긴 물건을 돌아올 때 그대로 가져왔는지 확인하는 휴대폰 웹 앱입니다. 두고 온 물건은 **그 물건 모양의 빈자리**로 보입니다.

- **오늘:** 챙긴 물건을 누르면 선반에서 빠지고, 돌아와서 누르면 제자리로 옵니다.
- **내 물건:** 물건을 찍으면 배경을 지우고 진짜 모습으로 놓습니다.
- **지나온 길:** 켜 두면 정한 간격마다 위치를 찍어, 두고 왔을 만한 곳을 좁혀 줍니다.
- **찾기 카드:** 있었던 때와 없어진 때, 지나온 곳을 한 장에 모읍니다.
- **기록:** 자주 두고 오는 물건과 요일, 장소를 보여 줍니다.

## GenRank.com 데이터

출처: [GenRank.com](https://www.genrank.com)

`scripts/genrank.mjs`가 GenRank.com API v2로 들고 다니는 물건에 대한 AI 답변을 받아 셉니다. `.github/workflows/genrank.yml`이 새 측정이 나온 뒤 매주 실행하고, 센 결과만 `data/genrank.json`에 저장합니다. 답변 원문은 저장소에 올리지 않습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `/categories` | 물건이 든 카테고리 찾기 |
| `/categories/{key}/questions` | 카테고리의 질문 목록 |
| `/runs` | 측정이 끝난 주 확인 |
| `/questions/{slug}/results` | 주마다 AI 답변 원문 |

API 키는 GitHub Actions의 비밀 값 `GENRANK_API_KEY`로만 읽습니다. 저장소와 화면에는 들어가지 않습니다.

## 실행하기

설치할 것은 없습니다. 이 폴더를 웹 서버로 열면 됩니다.

```bash
python3 -m http.server 8000
```

데이터를 직접 받으려면 Node.js 20 이상에서 실행합니다.

```bash
GENRANK_API_KEY=발급받은_키 node scripts/genrank.mjs
```

## 개인정보

물건 사진, 위치, 블루투스 기록은 모두 쓰는 기기에만 저장합니다. 위치는 직접 켰을 때만 기록하고 30일 뒤 지웁니다. 지도를 보거나 길을 찾을 때는 그 구역의 자료를 아래에 적은 서버에서 받으므로, 그 서버는 어느 구역을 요청했는지 알 수 있습니다.

## 쓴 도구

- 코드와 그림(SVG): Claude의 도움을 받아 만들었습니다. 화면 구성은 이미지 AI(Gemini)로 뽑은 시안을 바탕으로 코드로 다시 그렸습니다.
- 배경 지우기: onnxruntime-web(MIT), U²-Net u2netp(Apache-2.0). 자세한 내용은 `cut/LICENSES.txt`
- 글꼴: Pretendard(SIL OFL 1.1)

## 지도와 음성 안내

- **물건 찾기 지도:** 들른 곳을 차례로 놓고 "거기서 나올 때 있었나요?"에 답하면 찾을 곳이 줄어듭니다. 찾은 자리는 다음에 먼저 권합니다.
- **실시간 날씨:** [Open-Meteo](https://open-meteo.com/)(CC BY 4.0)의 예보로 비·추위·건조·햇볕 탭이 저절로 켜지고 선반의 물건이 바뀝니다. 지금부터 돌아올 때까지만 봅니다. 30분마다 새로 받고, 내 위치를 쓰면 10km쯤으로 뭉뚱그려 보냅니다.
- **걷는 길 찾기:** `map/road.js`. 벡터 타일의 길 모양을 받아 폰 안에서 길목 그래프를 만들고 A*로 짧은 길을 찾습니다. 남은 직선 거리를 어림값으로 쓰므로 답은 다익스트라와 같습니다. 다리와 지하도는 층을 나눠 잇지 않습니다. 직선 6km가 넘으면 찾지 않습니다. 인터넷 자료를 못 받는 시험판에서는 예시 지도 그림의 길 색 위에서 같은 A*로 찾습니다.
- **블루투스 물건:** Web Bluetooth로 이어진 동안 정한 간격마다 자리를 쌓고, 연결이 끊기는 순간의 위치를 남깁니다. 안드로이드 크롬과 삼성 인터넷에서 되며 아이폰은 안 됩니다. 앱이 화면에 떠 있어야 합니다.
- "지나온 길"은 전체 화면 지도로 열립니다. 두고 온 물건이 있을 만한 곳에 그 물건 모양 핀이 꽂히고, 막대를 밀면 시각별 위치가 나옵니다.
- 지도 그림은 OpenStreetMap(© OpenStreetMap 기여자, ODbL), 움직이는 부분은 Leaflet 1.9.4(BSD-2-Clause)입니다. 지도를 열면 보이는 구역의 그림을 OpenStreetMap 서버에서 받습니다. 위치 기록 자체는 보내지 않습니다.
- 길 자료는 [OpenFreeMap](https://openfreemap.org) [© OpenMapTiles](https://www.openmaptiles.org/) Data from [OpenStreetMap](https://www.openstreetmap.org/copyright)입니다.
- 지도를 못 받으면 길과 장소만 그리고, 예시 길은 `map/example.jpg`를 씁니다.
- 음성 안내는 "내 물건"에서 켭니다. 휴대폰에 든 한국어 목소리(Web Speech API)를 쓰고, 처음에는 꺼져 있습니다.
