# 생활꿀템 연구소 — 번호별 링크 모음

유튜브 채널 **생활꿀템 연구소**(`@kkultemlab-k5m`) 영상에서 소개한 제품을 번호별로 모아 두는 페이지입니다.
주소: **https://gurcjfdl.github.io/kkultem/**

## 새 번호 추가하는 법

1. `index.html`의 `<ul class="list" id="list">` 안에서 **가장 위**(목록 첫 항목)에 한 줄을 추가합니다. (최신 번호가 위로)
2. `data-num`(번호), `data-name`(검색에 걸릴 상품명), 화면에 보이는 상품명, 그리고 `href`에 쿠팡 파트너스 **`kkultemlab` 채널** 단축 링크를 넣습니다.
3. 상단·하단 공정위 대가성 문구와 검색창은 그대로 둡니다.
4. 저장소에 커밋·푸시하면 1분 안팎으로 페이지에 반영됩니다.

```html
<li class="item" data-num="17" data-name="상품명">
  <div class="num">17번<span>NUMBER</span></div>
  <div class="meta">
    <p class="name">상품명</p>
    <a class="go" href="https://link.coupang.com/a/단축코드" target="_blank" rel="noopener noreferrer">쿠팡에서 보기 →</a>
  </div>
</li>
```

## 현재 올라간 번호

| 번호 | 상품 |
| --- | --- |
| 16 | 신지모루 맥세이프 송풍구 거치대 |
| 15 | 코멧 홈 양면 극세사 차렵이불 |
| 14 | 쿠잉전자 핸디형 스팀다리미 1500W |
| 13 | VERVEO 무선 타이어 공기압 주입기 6000mAh |
| 5 | 히즈엔 무선 충전식 동작 감지 센서등 |
| 4 | 다룸 스마트 자동센서 쓰레기통 날개형 |

이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
