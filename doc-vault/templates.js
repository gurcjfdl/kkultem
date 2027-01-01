/* 행복행정사 문서고 · 양식 정의 (20종, 8개 업무 단계)
 * 모든 내용은 브라우저 안에서만 쓰이며 외부로 전송되지 않습니다.
 * [data-ph]  : 입력 안내(빈칸일 때 회색으로 보이는 글자)
 * [data-office] : 기본 사무소 정보로 채워지는 칸 (officeName, adminName, address, phone, email, licenseNo)
 * {{today}}  : 만드는 날짜(한글), {{date}} : 만드는 날짜(2027-01-01)
 */
(function () {
  'use strict';

  var STAGES = [
    { id: 'counsel',  name: '상담·수임',        desc: '첫 문의를 기록하고 보수 안내까지' },
    { id: 'retainer', name: '계약·위임',        desc: '수임 계약서와 위임장' },
    { id: 'permit',   name: '인허가·창업',      desc: '요건 검토, 사업계획, 구비서류, 변경 정리' },
    { id: 'procure',  name: '조달·기업인증',    desc: '직접생산확인, 기업인증, 협상에 의한 계약' },
    { id: 'notice',   name: '통고·확인',        desc: '내용증명, 사실확인서, 탄원서' },
    { id: 'remedy',   name: '진정·고소·구제',   desc: '진정서, 고소장, 정보공개, 행정심판' },
    { id: 'assembly', name: '단체·총회',        desc: '창립·정기총회 의사록' },
    { id: 'manage',   name: '사건 관리',        desc: '진행 보고서와 회의록' }
  ];

  var FOOT = '<p class="doc-foot"><span data-office="officeName" data-ph="사무소명"></span> · <span data-office="address" data-ph="사무소 주소"></span> · <span data-office="phone" data-ph="전화번호"></span></p>';

  var T = [];

  /* ───────────────────────── 01 상담 기록지 ───────────────────────── */
  T.push({
    id: 'counsel-record', stage: 'counsel', no: 1,
    name: '상담 기록지 (초진)',
    short: '첫 상담 내용을 한 장으로',
    summary: '첫 문의에서 의뢰 내용, 현재 상황, 확인이 필요한 사항, 안내한 보수와 다음 단계를 한 장에 정리하는 초진 상담 기록지입니다. 상담이 끝난 뒤 그대로 회신 요약이나 내부 기록으로 쓸 수 있습니다.',
    guide: ['상담 직후 10분 안에 적으면 기억이 가장 정확합니다.', '의뢰인에게 안내한 보수와 별도 비용은 따로 적어 두면 나중에 분쟁이 줄어듭니다.', '상담 결과에서 수임·보류를 고르고 다음 연락 일정을 꼭 남기세요.'],
    keywords: ['상담', '초진', '기록', '문의', '클라이언트'],
    html: '<h1 class="doc-title">상담 기록지</h1>\n' +
      '<p class="doc-sub">초진 상담 · 행복행정사사무소</p>\n' +
      '<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>\n' +
      '<tr><th>상담일시</th><td>{{today}} <span data-ph="시간 (예: 오후 2시)"></span></td><th>상담 방법</th><td data-ph="방문 / 전화 / 온라인 / 문자"></td></tr>\n' +
      '<tr><th>의뢰인</th><td data-ph="성명 또는 상호"></td><th>연락처</th><td data-ph="휴대전화"></td></tr>\n' +
      '<tr><th>이메일</th><td data-ph="선택 입력"></td><th>상담 경로</th><td data-ph="지인 소개 / 블로그 / 검색 / 기타"></td></tr>\n' +
      '<tr><th>담당</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td><th>사건명</th><td data-ph="사건을 한 줄로 부르는 이름"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">1. 의뢰 내용</h2>\n' +
      '<p class="line" data-ph="고객이 무엇을 하려는지, 지금 어디까지 진행됐는지 적습니다."></p>\n' +
      '<p class="line" data-ph="요청하는 결과(허가·신고·인증·구제 등)를 한 줄로 정리합니다."></p>\n' +
      '<h2 class="sec">2. 현재 상황과 관련 기관</h2>\n' +
      '<table class="grid"><colgroup><col style="width:22%"><col style="width:48%"><col style="width:30%"></colgroup><thead><tr><th>구분</th><th>내용</th><th>관련 기관·담당</th></tr></thead><tbody>\n' +
      '<tr><td>사업장·주소</td><td data-ph="소재지, 면적, 임대 여부 등"></td><td data-ph="관할 시·군·구"></td></tr>\n' +
      '<tr><td>진행 상태</td><td data-ph="신청 전 / 보완 요구 / 불허가 등"></td><td data-ph="부서명·담당자"></td></tr>\n' +
      '<tr><td>기한·일정</td><td data-ph="법정 기한, 희망 일정"></td><td data-ph=""></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">3. 확인이 필요한 사항</h2>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="등기사항전부증명서·사업자등록증 등 기본 서류"></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="임대차계약서·건물 등기부 등 사업장 권리관계"></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="기존 허가·신고·등록 번호와 내용"></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="행정청에서 받은 문서(보완 요구서, 처분서 등)"></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="기한 산정에 필요한 날짜(처분일, 송달일)"></span></p>\n' +
      '<h2 class="sec">4. 예상 쟁점</h2>\n' +
      '<p class="line" data-ph="걸릴 만한 요건이나 기관에서 문제 삼을 수 있는 부분을 적습니다."></p>\n' +
      '<h2 class="sec">5. 안내한 내용과 다음 단계</h2>\n' +
      '<table class="grid"><colgroup><col style="width:22%"><col style="width:48%"><col style="width:30%"></colgroup><thead><tr><th>구분</th><th>안내 내용</th><th>일정·담당</th></tr></thead><tbody>\n' +
      '<tr><td>진행 절차</td><td data-ph="단계와 예상 기간"></td><td data-ph=""></td></tr>\n' +
      '<tr><td>예상 보수</td><td data-ph="보수와 별도 비용(관공서 수수료 등)"></td><td data-ph="견적서 발송 여부"></td></tr>\n' +
      '<tr><td>의뢰인 준비물</td><td data-ph="상담 후 받아야 할 자료"></td><td data-ph="제출 기한"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">6. 상담 결과</h2>\n' +
      '<p class="chk"><span class="cb">☐</span> 수임 진행&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 검토 후 회신&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 타 기관 안내&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 진행 어려움</p>\n' +
      '<p class="line" data-ph="결과와 다음 연락 일정을 적습니다."></p>\n' +
      '<div class="sign-block"><p>{{today}}</p><p>기록자 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>\n' + FOOT
  });

  /* ───────────────────────── 02 견적서·보수 안내서 ───────────────────────── */
  T.push({
    id: 'fee-quote', stage: 'counsel', no: 2,
    name: '견적서·보수 안내서',
    short: '보수 내역과 지급 일정을 투명하게',
    summary: '의뢰인에게 보내는 보수 견적서입니다. 업무 범위, 산출 내역, 별도 비용, 지급 일정, 포함·불포함 사항을 구분해 적어 분쟁 소지를 줄입니다.',
    guide: ['보수에 포함되지 않는 비용(관공서 수수료, 인지대, 공증료, 우편료 등)을 반드시 따로 적습니다.', '견적 유효기간과 착수금 입금 시점을 명시하세요.', '업무 범위는 하지 않는 일까지 적어 두면 나중에 안전합니다.'],
    keywords: ['견적', '보수', '수수료', '비용', '안내'],
    html: '<h1 class="doc-title">견적서 · 보수 안내서</h1>\n' +
      '<p class="doc-sub">업무 범위와 보수 내역을 안내드립니다</p>\n' +
      '<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>\n' +
      '<tr><th>견적번호</th><td data-ph="예: 견적-2027-001"></td><th>견적일</th><td>{{today}}</td></tr>\n' +
      '<tr><th>의뢰인</th><td data-ph="성명 또는 상호"></td><th>담당자</th><td data-ph="연락처·이메일"></td></tr>\n' +
      '<tr><th>사건명</th><td colspan="3" data-ph="견적 대상 사건 이름"></td></tr>\n' +
      '<tr><th>유효기간</th><td data-ph="예: 견적일부터 14일"></td><th>발행</th><td><span data-office="officeName" data-ph="사무소명"></span></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">1. 업무 범위</h2>\n' +
      '<p class="line" data-ph="수행하는 업무를 구체적으로 적습니다. (예: ○○ 영업신고 신청서 작성부터 신고증 수령까지)"></p>\n' +
      '<p class="line" data-ph="수행하지 않는 업무가 있으면 여기에 적습니다. (예: 시설 공사, 소방·전기 설비 시공은 포함하지 않음)"></p>\n' +
      '<h2 class="sec">2. 보수 산출 내역</h2>\n' +
      '<table class="grid"><colgroup><col style="width:26%"><col style="width:44%"><col style="width:30%"></colgroup><thead><tr><th>항목</th><th>내용</th><th>금액 (원)</th></tr></thead><tbody>\n' +
      '<tr><td>기본 보수</td><td data-ph="업무 성격과 분량"></td><td class="r" data-ph="0"></td></tr>\n' +
      '<tr><td>추가 보수</td><td data-ph="추가 업무·보완 대응 등"></td><td class="r" data-ph="0"></td></tr>\n' +
      '<tr><td>부가가치세</td><td data-ph="해당 여부"></td><td class="r" data-ph="0"></td></tr>\n' +
      '<tr><td><strong>합계</strong></td><td data-ph=""></td><td class="r" data-ph="0"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h3 class="sub">별도 비용 (보수에 포함되지 않음)</h3>\n' +
      '<p class="line" data-ph="관공서 수수료, 인지대, 공증료, 우편료, 등기·증명 발급비 등 실제 드는 비용은 의뢰인 부담입니다."></p>\n' +
      '<h2 class="sec">3. 지급 일정</h2>\n' +
      '<table class="grid"><colgroup><col style="width:20%"><col style="width:22%"><col style="width:34%"><col style="width:24%"></colgroup><thead><tr><th>구분</th><th>비율</th><th>금액 (원)</th><th>지급 시기</th></tr></thead><tbody>\n' +
      '<tr><td>착수금</td><td data-ph="예: 50%"></td><td class="r" data-ph="0"></td><td data-ph="수임 계약일"></td></tr>\n' +
      '<tr><td>잔금</td><td data-ph="예: 50%"></td><td class="r" data-ph="0"></td><td data-ph="결과물 수령 시"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">4. 포함·불포함 사항</h2>\n' +
      '<table class="grid"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><tbody>\n' +
      '<tr><th>포함</th><th>불포함</th></tr>\n' +
      '<tr><td data-ph="신청서 작성, 접수, 보완 대응, 결과 수령 등"></td><td data-ph="관공서 수수료, 시설 공사, 별도 법률 자문 등"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">5. 유의 사항</h2>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="의뢰인이 제공한 자료가 사실과 다르거나 부족해 생긴 불이익은 의뢰인 책임입니다."></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="허가·인증 여부는 행정청 판단이므로 결과를 보장하지 않습니다."></span></p>\n' +
      '<p class="chk"><span class="cb">☐</span> <span data-ph="견적 유효기간이 지나면 보수가 달라질 수 있습니다."></span></p>\n' +
      '<div class="sign-block"><p>{{today}}</p><p><span data-office="officeName" data-ph="사무소명"></span></p><p>대표 행정사 <span data-office="adminName" data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></p><p><span data-office="phone" data-ph="전화번호"></span></p></div>\n' + FOOT
  });

  /* ───────────────────────── 03 수임 위임계약서 ───────────────────────── */
  T.push({
    id: 'retainer-agreement', stage: 'retainer', no: 3,
    name: '수임 위임계약서 (표준)',
    short: '보수·범위·해지까지 표준 조항',
    summary: '행정사 업무 수임 시 의뢰인과 체결하는 표준 위임계약서입니다. 위임 업무의 범위, 보수와 비용, 자료 협력 의무, 계약 해지, 비밀유지, 특약 사항까지 담았습니다.',
    guide: ['위임 업무 범위는 결과물 기준으로 구체적으로 적습니다.', '성공보수를 받는 경우 그 비율과 지급 시점을 제5조에 적습니다.', '특약 사항에는 환불 기준이나 추가 업무 보수를 적어 두면 좋습니다.'],
    keywords: ['위임계약', '계약서', '수임', '표준', '약정'],
    html: '<h1 class="doc-title">업무 수임 위임계약서</h1>\n' +
      '<p class="doc-sub">행정사 업무 수임에 관한 표준 계약서</p>\n' +
      '<h2 class="sec">계약 당사자</h2>\n' +
      '<table class="grid meta"><colgroup><col style="width:16%"><col style="width:34%"><col style="width:16%"><col style="width:34%"></colgroup><tbody>\n' +
      '<tr><th>위임인 (갑)</th><td data-ph="성명 또는 상호"></td><th>생년월일·등록번호</th><td data-ph="개인: 생년월일 / 법인: 사업자등록번호"></td></tr>\n' +
      '<tr><th>주소</th><td colspan="3" data-ph="갑의 주소"></td></tr>\n' +
      '<tr><th>연락처</th><td data-ph="전화번호"></td><th>이메일</th><td data-ph="이메일 주소"></td></tr>\n' +
      '<tr><th>수임인 (을)</th><td data-ph="행복행정사사무소"></td><th>대표 행정사</th><td data-ph="권혁철"></td></tr>\n' +
      '<tr><th>사무소 주소</th><td data-ph="대전광역시 중구 목중로 12, 3층"></td><th>연락처</th><td data-ph="010-4845-3510"></td></tr>\n' +
      '</tbody></table>\n' +
      '<p>위임인(갑)과 수임인(을)은 아래와 같이 행정사 업무의 수임에 관한 계약을 체결한다.</p>\n' +
      '<h2 class="sec">제1조 (위임 사항)</h2>\n' +
      '<p>① 갑은 을에게 <span data-ph="사건명"></span>에 관한 다음 업무를 위임한다.</p>\n' +
      '<p>위임 업무: <span data-ph="예: ○○ 영업신고 및 변경신고의 신청서 작성·제출 대리와 보완 대응"></span></p>\n' +
      '<p>② 을은 위 업무를 성실히 수행하며, 업무 진행 상황을 갑에게 알린다.</p>\n' +
      '<h2 class="sec">제2조 (위임 범위)</h2>\n' +
      '<p>① 위임 범위는 제1조에 적은 업무에 한정하며, 다음 행위는 별도 서면 합의가 없는 한 포함하지 않는다.</p>\n' +
      '<p>별도 업무: <span data-ph="예: 소송·행정심판 대리, 시설 공사, 다른 기관의 별도 인허가"></span></p>\n' +
      '<h2 class="sec">제3조 (보수)</h2>\n' +
      '<p>① 갑은 을에게 보수로 금 <span data-ph="금액을 숫자로"></span>원(₩ <span data-ph="숫자"></span>)을 지급한다.</p>\n' +
      '<p>② 부가가치세는 <span data-ph="별도 / 포함"></span>로 한다.</p>\n' +
      '<h2 class="sec">제4조 (보수의 지급 시기)</h2>\n' +
      '<p>① 갑은 계약 체결 시 착수금으로 금 <span data-ph="착수금"></span>원을 지급한다.</p>\n' +
      '<p>② 잔금 금 <span data-ph="잔금"></span>원은 <span data-ph="예: 신청 접수 후 / 결과물 수령 시"></span>에 지급한다.</p>\n' +
      '<h2 class="sec">제5조 (성공보수)</h2>\n' +
      '<p>성공보수: <span data-ph="예: 없음 / 허가 시 보수의 10% 추가"></span></p>\n' +
      '<h2 class="sec">제6조 (비용의 부담)</h2>\n' +
      '<p>관공서 수수료, 인지대, 공증료, 증명 발급비, 우편료 등 업무 수행에 직접 드는 비용은 갑이 부담한다.</p>\n' +
      '<h2 class="sec">제7조 (갑의 협력 의무)</h2>\n' +
      '<p>① 갑은 업무 수행에 필요한 자료를 사실대로 제공하고, 요청받은 날부터 <span data-ph="예: 7일"></span> 이내에 협조한다.</p>\n' +
      '<p>② 갑이 제공한 자료가 사실과 다르거나 늦어져 생긴 지연·불이익은 을이 책임지지 않는다.</p>\n' +
      '<h2 class="sec">제8조 (계약의 해제·해지)</h2>\n' +
      '<p>① 갑은 업무 완료 전에 서면으로 계약을 해지할 수 있다. 이 경우 이미 수행한 업무에 해당하는 보수는 반환하지 않는다.</p>\n' +
      '<p>② 을은 갑이 자료 제공을 거부하거나 허위 자료를 제공한 경우 계약을 해지할 수 있다.</p>\n' +
      '<h2 class="sec">제9조 (비밀유지)</h2>\n' +
      '<p>을은 업무 수행 중 알게 된 갑의 비밀을 갑의 동의 없이 제3자에게 누설하지 않는다. 다만 법령에 따라 요구되는 경우는 예외로 한다.</p>\n' +
      '<h2 class="sec">제10조 (손해배상 및 면책)</h2>\n' +
      '<p>① 을은 고의 또는 중대한 과실로 갑에게 손해를 입힌 경우 이를 배상한다.</p>\n' +
      '<p>② 허가·인증 등 행정청의 판단 결과 자체에 대해서는 을이 책임을 지지 않는다.</p>\n' +
      '<h2 class="sec">제11조 (특약 사항)</h2>\n' +
      '<p class="line" data-ph="환불 기준, 추가 업무 보수, 자료 반환 등 특별히 정한 사항을 적습니다."></p>\n' +
      '<h2 class="sec">제12조 (분쟁의 해결)</h2>\n' +
      '<p>이 계약에 관한 분쟁은 <span data-ph="예: 대전지방법원"></span>의 관할로 한다.</p>\n' +
      '<p>이 계약의 내용을 확인하고, 계약서 2부를 작성하여 갑과 을이 서명 또는 날인한 후 각 1부씩 보관한다.</p>\n' +
      '<p class="center">{{today}}</p>\n' +
      '<table class="grid sign"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><tbody>\n' +
      '<tr><th>위임인 (갑)</th><th>수임인 (을)</th></tr>\n' +
      '<tr><td><span data-ph="성명 또는 상호"></span><br><span class="muted">(서명 또는 날인)</span></td><td><span data-office="officeName" data-ph="사무소명"></span><br>대표 행정사 <span data-office="adminName" data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></td></tr>\n' +
      '</tbody></table>\n' + FOOT
  });

  /* ───────────────────────── 04 행정사 위임장 ───────────────────────── */
  T.push({
    id: 'power-of-attorney', stage: 'retainer', no: 4,
    name: '행정사 위임장 (일반·인허가·출입국)',
    short: '제출처에 내는 표준 위임장',
    summary: '행정청이나 출입국·외국인관서에 제출하는 행정사 위임장입니다. 위임인·수임인 정보, 위임 사항, 위임 범위, 제출처를 한 장에 담았습니다.',
    guide: ['위임 사항은 "무엇을, 어느 기관에, 어디까지"인지 한 문장으로 적습니다.', '신청·접수·보완·수령 중 위임하는 범위를 분명히 표시하세요.', '제출처가 요구하는 서식이 있으면 그 서식을 우선합니다.'],
    keywords: ['위임장', '대리', '출입국', '인허가', '제출'],
    html: '<h1 class="doc-title">위 임 장</h1>\n' +
      '<p class="doc-sub">행정사 업무 대리 위임</p>\n' +
      '<h2 class="sec">1. 위임인</h2>\n' +
      '<table class="grid meta"><colgroup><col style="width:16%"><col style="width:34%"><col style="width:16%"><col style="width:34%"></colgroup><tbody>\n' +
      '<tr><th>성명 (상호)</th><td data-ph="위임인 성명 또는 법인명"></td><th>생년월일 (등록번호)</th><td data-ph="개인: 생년월일 / 법인: 사업자등록번호"></td></tr>\n' +
      '<tr><th>주소</th><td colspan="3" data-ph="위임인 주소"></td></tr>\n' +
      '<tr><th>연락처</th><td data-ph="전화번호"></td><th>관계</th><td data-ph="본인 / 법인 대표자 등"></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">2. 수임인</h2>\n' +
      '<table class="grid meta"><colgroup><col style="width:16%"><col style="width:34%"><col style="width:16%"><col style="width:34%"></colgroup><tbody>\n' +
      '<tr><th>성명</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td><th>등록번호</th><td><span data-office="licenseNo" data-ph="행정사 등록번호"></span></td></tr>\n' +
      '<tr><th>사무소</th><td><span data-office="officeName" data-ph="사무소명"></span></td><th>연락처</th><td><span data-office="phone" data-ph="전화번호"></span></td></tr>\n' +
      '<tr><th>사무소 주소</th><td colspan="3"><span data-office="address" data-ph="사무소 주소"></span></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">3. 위임 사항</h2>\n' +
      '<table class="grid"><colgroup><col style="width:20%"><col style="width:48%"><col style="width:32%"></colgroup><thead><tr><th>구분</th><th>내용</th><th>제출처</th></tr></thead><tbody>\n' +
      '<tr><td>사건명</td><td data-ph="위임 사건 이름"></td><td data-ph="행정청·부서명"></td></tr>\n' +
      '<tr><td>위임 사항</td><td data-ph="예: ○○ 영업신고서 작성 및 제출, 보완 요구에 대한 답변"></td><td data-ph=""></td></tr>\n' +
      '<tr><td>대상</td><td data-ph="사업장·신청인·외국인 성명 등"></td><td data-ph=""></td></tr>\n' +
      '</tbody></table>\n' +
      '<h2 class="sec">4. 위임 범위</h2>\n' +
      '<p class="chk"><span class="cb">☐</span> 신청서 작성&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 신청·접수&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 보완 자료 제출&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 결과 문서 수령</p>\n' +
      '<p class="chk"><span class="cb">☐</span> 상담·질의 응대&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 신고·등록 사항 변경&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 기타: <span data-ph="추가 범위"></span></p>\n' +
      '<p>위임인은 위 사항에 관하여 위 수임인에게 권한을 위임하며, 수임인이 제출·수령한 문서는 위임인이 직접 한 것으로 본다.</p>\n' +
      '<p class="center">{{today}}</p>\n' +
      '<table class="grid sign"><colgroup><col style="width:30%"><col style="width:70%"></colgroup><tbody>\n' +
      '<tr><th>위임인</th><td><span data-ph="성명 또는 상호"></span> <span class="muted">(서명 또는 날인)</span></td></tr>\n' +
      '<tr><th>수임인</th><td><span data-office="officeName" data-ph="사무소명"></span> 대표 행정사 <span data-office="adminName" data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></td></tr>\n' +
      '</tbody></table>\n' + FOOT
  });

  /* ───────────────────────── 05 인허가 요건 검토서 ───────────────────────── */
  T.push({
    id: 'permit-review', stage: 'permit', no: 5,
    name: '인허가 요건 검토서',
    short: '요건별 충족·보완·해당없음 정리',
    summary: '새 인허가·등록·신고를 맡기 전에 법령 요건을 항목별로 대조해 충족·보완·해당없음을 정리하고, 절차 일정과 예상 비용, 종합 의견을 남기는 검토서입니다.',
    guide: ['요건마다 근거 법령 조문을 적어 두면 기관 대응 때 근거로 씁니다.', '보완이 필요한 항목은 누가 무엇을 언제까지 할지 적습니다.', '해당없음도 표시해 두어야 검토한 흔적이 남습니다.'],
    keywords: ['인허가', '요건', '검토', '법령', '등록', '신고'],
    html: `<h1 class="doc-title">인허가 요건 검토서</h1>
<p class="doc-sub">신청 전 요건 대조 · 행복행정사사무소</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사건명</th><td data-ph="검토 대상 사업 이름"></td><th>검토일</th><td>{{today}}</td></tr>
<tr><th>신청인</th><td data-ph="성명 또는 상호"></td><th>담당</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
<tr><th>신청 유형</th><td data-ph="신규 / 변경 / 갱신 / 승계 등"></td><th>관할 행정청</th><td data-ph="시·군·구, 부서명"></td></tr>
<tr><th>사업장</th><td colspan="3" data-ph="소재지, 면적, 업종"></td></tr>
</tbody></table>
<h2 class="sec">1. 근거 법령과 절차</h2>
<table class="grid"><colgroup><col style="width:28%"><col style="width:44%"><col style="width:28%"></colgroup><tbody>
<tr><th>근거 법령</th><td data-ph="법률명과 조문 (예: ○○법 제○조)"></td><th>시행령·규칙</th><td data-ph=""></td></tr>
<tr><th>처리 기간</th><td data-ph="법정 처리 기간"></td><th>수수료</th><td data-ph="금액"></td></tr>
</tbody></table>
<h2 class="sec">2. 요건 검토</h2>
<table class="grid"><colgroup><col style="width:5%"><col style="width:22%"><col style="width:30%"><col style="width:13%"><col style="width:30%"></colgroup><thead><tr><th>번호</th><th>요건</th><th>기준 내용</th><th>검토 결과</th><th>근거·비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="시설 기준"></td><td data-ph="면적, 설비 등 기준"></td><td data-ph="충족 / 보완 / 해당없음"></td><td data-ph="조문, 확인 자료"></td></tr>
<tr><td class="c">2</td><td data-ph="자격 기준"></td><td data-ph="자격·결격 여부"></td><td data-ph="충족 / 보완 / 해당없음"></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="입지 기준"></td><td data-ph="용도지역, 거리 제한 등"></td><td data-ph="충족 / 보완 / 해당없음"></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="인력 기준"></td><td data-ph="자격증, 고용 인원 등"></td><td data-ph="충족 / 보완 / 해당없음"></td><td data-ph=""></td></tr>
<tr><td class="c">5</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">3. 보완 필요 사항</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:38%"><col style="width:24%"><col style="width:14%"><col style="width:18%"></colgroup><thead><tr><th>번호</th><th>보완 내용</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="무엇을 준비해야 하는지"></td><td data-ph="의뢰인 / 행정사"></td><td data-ph="날짜"></td><td data-ph="예정 / 진행 / 완료"></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 절차 일정</h2>
<table class="grid"><colgroup><col style="width:8%"><col style="width:32%"><col style="width:22%"><col style="width:20%"><col style="width:18%"></colgroup><thead><tr><th>순서</th><th>단계</th><th>기간</th><th>담당</th><th>비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="서류 준비"></td><td data-ph="예: 3일"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="신청·접수"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="현장 조사·보완"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="허가·신고증 수령"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">5. 예상 비용</h2>
<table class="grid"><colgroup><col style="width:30%"><col style="width:40%"><col style="width:30%"></colgroup><thead><tr><th>항목</th><th>내용</th><th>금액 (원)</th></tr></thead><tbody>
<tr><td>관공서 수수료</td><td data-ph=""></td><td class="r" data-ph="0"></td></tr>
<tr><td>행정사 보수</td><td data-ph=""></td><td class="r" data-ph="0"></td></tr>
<tr><td>기타 실비</td><td data-ph=""></td><td class="r" data-ph="0"></td></tr>
</tbody></table>
<h2 class="sec">6. 종합 의견</h2>
<p class="line" data-ph="신청 가능 여부, 예상되는 어려움, 진행 방향을 정리합니다."></p>
<p class="chk"><span class="cb">☐</span> 신청 진행 가능&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 보완 후 진행&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 선행 절차 필요&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 진행 어려움</p>
<div class="sign-block"><p>{{today}}</p><p>검토자 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 06 사업계획서 ───────────────────────── */
  T.push({
    id: 'business-plan', stage: 'permit', no: 6,
    name: '사업계획서 (표준)',
    short: '인허가·지원사업용 표준 사업계획',
    summary: '인허가 신청이나 지원사업 신청에 첨부하는 표준 사업계획서입니다. 사업 개요, 배경, 시장, 운영 계획, 자금 조달, 매출 계획, 일정표를 표로 정리했습니다.',
    guide: ['숫자는 근거(견적서, 시세, 통계)를 함께 적어야 설득력이 생깁니다.', '자금 조달처와 사용처를 같은 항목명으로 맞춰 표를 대조하기 쉽게 합니다.', '일정표는 월 단위로 끊어 적으면 관리하기 편합니다.'],
    keywords: ['사업계획서', '사업계획', '창업', '지원사업', '자금'],
    html: `<h1 class="doc-title">사업계획서</h1>
<p class="doc-sub">사업 추진 계획 및 운영 방안</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사업명</th><td data-ph="사업 이름"></td><th>작성일</th><td>{{today}}</td></tr>
<tr><th>대표자</th><td data-ph="성명"></td><th>연락처</th><td data-ph="전화번호·이메일"></td></tr>
<tr><th>사업 형태</th><td data-ph="개인 / 법인 / 협동조합 등"></td><th>업종</th><td data-ph="업종명"></td></tr>
<tr><th>사업장</th><td colspan="3" data-ph="소재지와 면적"></td></tr>
</tbody></table>
<h2 class="sec">1. 사업 개요</h2>
<p class="line" data-ph="무엇을, 누구에게, 어떻게 제공하는 사업인지 세 문장 안으로 적습니다."></p>
<table class="grid"><colgroup><col style="width:24%"><col style="width:76%"></colgroup><tbody>
<tr><th>주요 상품·서비스</th><td data-ph="품목, 서비스 내용"></td></tr>
<tr><th>주 고객</th><td data-ph="고객층과 주 사용처"></td></tr>
<tr><th>차별점</th><td data-ph="기존 사업자와 다른 점"></td></tr>
</tbody></table>
<h2 class="sec">2. 추진 배경과 목적</h2>
<p class="line" data-ph="사업을 시작하게 된 배경과 시장의 필요성을 적습니다."></p>
<h2 class="sec">3. 시장 현황</h2>
<table class="grid"><colgroup><col style="width:26%"><col style="width:44%"><col style="width:30%"></colgroup><thead><tr><th>구분</th><th>내용</th><th>근거 자료</th></tr></thead><tbody>
<tr><td>시장 규모</td><td data-ph=""></td><td data-ph="통계, 보고서"></td></tr>
<tr><td>경쟁 현황</td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td>예상 수요</td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 운영 계획</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:78%"></colgroup><tbody>
<tr><th>인력</th><td data-ph="대표자, 직원 수와 역할"></td></tr>
<tr><th>시설·설비</th><td data-ph="매장·공장·장비 등"></td></tr>
<tr><th>운영 방식</th><td data-ph="영업시간, 생산·판매 방식"></td></tr>
</tbody></table>
<h2 class="sec">5. 자금 소요와 조달 계획</h2>
<table class="grid"><colgroup><col style="width:26%"><col style="width:22%"><col style="width:26%"><col style="width:26%"></colgroup><thead><tr><th>사용 항목</th><th>금액 (원)</th><th>조달처</th><th>비고</th></tr></thead><tbody>
<tr><td>시설·설비</td><td class="r" data-ph="0"></td><td data-ph="자기 자금 / 대출 / 지원금"></td><td data-ph=""></td></tr>
<tr><td>임차·보증금</td><td class="r" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td>운전 자금</td><td class="r" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td>합계</td><td class="r" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">6. 매출·수익 계획</h2>
<table class="grid"><colgroup><col style="width:20%"><col style="width:20%"><col style="width:20%"><col style="width:20%"><col style="width:20%"></colgroup><thead><tr><th>구분</th><th>1년차</th><th>2년차</th><th>3년차</th><th>비고</th></tr></thead><tbody>
<tr><td>매출</td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td data-ph=""></td></tr>
<tr><td>비용</td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td data-ph=""></td></tr>
<tr><td>손익</td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td class="r" data-ph="0"></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">7. 추진 일정</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:56%"><col style="width:22%"></colgroup><thead><tr><th>시기</th><th>내용</th><th>담당</th></tr></thead><tbody>
<tr><td data-ph="1개월 차"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="2개월 차"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="3개월 차"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">8. 향후 계획과 기대 효과</h2>
<p class="line" data-ph="고용 창출, 매출 목표, 지역 기여 등 기대 효과를 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p>대표자 <span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></p></div>
${FOOT}`
  });

  /* ───────────────────────── 07 구비서류 체크리스트 ───────────────────────── */
  T.push({
    id: 'document-checklist', stage: 'permit', no: 7,
    name: '구비서류 체크리스트 (내부용)',
    short: '서류 수집·발급·제출 상태 관리',
    summary: '신청에 필요한 서류를 빠짐없이 챙기기 위한 내부 관리용 체크리스트입니다. 발급처, 부수, 수집 상태, 담당을 표로 두고 누락과 기한을 한눈에 봅니다.',
    guide: ['발급일과 유효기간을 같이 적으면 만료된 서류를 막을 수 있습니다.', '의뢰인이 직접 발급해야 하는 서류와 행정사가 뗄 수 있는 서류를 구분하세요.', '제출 부수(원본·사본)를 꼭 적어 두세요.'],
    keywords: ['구비서류', '체크리스트', '서류', '준비물', '수집'],
    html: `<h1 class="doc-title">구비서류 체크리스트</h1>
<p class="doc-sub">내부 관리용 · 외부 제출용 아님</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사건명</th><td data-ph="사건 이름"></td><th>의뢰인</th><td data-ph="성명 또는 상호"></td></tr>
<tr><th>신청 구분</th><td data-ph="신규 / 변경 / 갱신 등"></td><th>제출처</th><td data-ph="행정청·부서"></td></tr>
<tr><th>제출 예정일</th><td data-ph="날짜"></td><th>담당</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
</tbody></table>
<h2 class="sec">1. 서류 목록</h2>
<table class="grid"><colgroup><col style="width:5%"><col style="width:27%"><col style="width:14%"><col style="width:11%"><col style="width:9%"><col style="width:14%"><col style="width:10%"><col style="width:10%"></colgroup><thead><tr><th>번호</th><th>서류명</th><th>발급처</th><th>발급일</th><th>부수</th><th>수집 상태</th><th>담당</th><th>비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="신청서"></td><td data-ph="행정사 작성"></td><td data-ph=""></td><td data-ph="1"></td><td data-ph="완료"></td><td data-ph="행정사"></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="사업자등록증 사본"></td><td data-ph="의뢰인"></td><td data-ph=""></td><td data-ph="1"></td><td data-ph="요청"></td><td data-ph="의뢰인"></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="임대차계약서 사본"></td><td data-ph="의뢰인"></td><td data-ph=""></td><td data-ph="1"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="건물 등기사항전부증명서"></td><td data-ph="인터넷등기소"></td><td data-ph=""></td><td data-ph="1"></td><td data-ph=""></td><td data-ph="행정사"></td><td data-ph=""></td></tr>
<tr><td class="c">5</td><td data-ph="시설 도면"></td><td data-ph="의뢰인"></td><td data-ph=""></td><td data-ph="1"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">6</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">7</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p class="chk"><span class="cb">☐</span> 수집 상태 표시: 완료 / 요청 / 발급 대기 / 해당없음</p>
<h2 class="sec">2. 누락·확인 사항</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="의뢰인에게 아직 받지 못한 서류와 재요청 일정"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="유효기간이 지났거나 임박한 서류"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="원본 제출이 필요한 서류"></span></p>
<h2 class="sec">3. 발급·제출 순서</h2>
<table class="grid"><colgroup><col style="width:8%"><col style="width:34%"><col style="width:20%"><col style="width:18%"><col style="width:20%"></colgroup><thead><tr><th>순서</th><th>할 일</th><th>담당</th><th>예정일</th><th>상태</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 주의 사항</h2>
<p class="line" data-ph="서류별 유효기간, 직인 누락, 원본·사본 구분, 외국어 서류 번역·공증 여부 등을 적습니다."></p>
${FOOT}`
  });

  /* ───────────────────────── 08 영업신고·등록 변경 정리표 ───────────────────────── */
  T.push({
    id: 'permit-change-table', stage: 'permit', no: 8,
    name: '영업신고·등록 변경 정리표',
    short: '무엇이 바뀌면 어디에 어떻게 신고하나',
    summary: '대표자·주소·영업장·종목 등이 바뀔 때 변경 전후를 대조하고, 신고 대상 기관과 절차, 제출 서류, 처리 기간을 정리하는 표입니다.',
    guide: ['변경 사유가 생긴 날과 법정 신고 기한을 먼저 확인해 기한에 적습니다.', '변경 항목마다 근거 서류(등기부, 계약서, 인허가증)를 함께 적습니다.', '변경 뒤 갱신이 필요한 다른 인허가도 함께 적어 두세요.'],
    keywords: ['영업신고', '변경', '등록', '정리표', '대조'],
    html: `<h1 class="doc-title">영업신고·등록 변경 정리표</h1>
<p class="doc-sub">변경 전후 대조 및 절차 정리</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사업장명</th><td data-ph="상호"></td><th>대표자</th><td data-ph="성명"></td></tr>
<tr><th>사업자등록번호</th><td data-ph="000-00-00000"></td><th>영업 종목</th><td data-ph="업종·종목"></td></tr>
<tr><th>영업장 주소</th><td colspan="3" data-ph="현재 주소"></td></tr>
<tr><th>변경 사유 발생일</th><td data-ph="날짜"></td><th>신고 기한</th><td data-ph="법정 기한 확인"></td></tr>
</tbody></table>
<h2 class="sec">1. 변경 항목 대조</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:15%"><col style="width:23%"><col style="width:23%"><col style="width:33%"></colgroup><thead><tr><th>번호</th><th>구분</th><th>변경 전</th><th>변경 후</th><th>근거 서류</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="대표자"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="영업장 주소"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="영업장 면적"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="영업의 종류·종목"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">5</td><td data-ph="상호"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">2. 절차와 제출 서류</h2>
<table class="grid"><colgroup><col style="width:18%"><col style="width:32%"><col style="width:16%"><col style="width:16%"><col style="width:18%"></colgroup><thead><tr><th>변경 항목</th><th>제출 서류</th><th>접수 기관</th><th>처리 기간</th><th>수수료</th></tr></thead><tbody>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">3. 처리 일정</h2>
<table class="grid"><colgroup><col style="width:8%"><col style="width:36%"><col style="width:20%"><col style="width:18%"><col style="width:18%"></colgroup><thead><tr><th>순서</th><th>할 일</th><th>담당</th><th>예정일</th><th>완료일</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="서류 준비"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="변경 신고·신청"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="변경 증명서·등록증 수령"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 함께 챙길 사항</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="변경된 내용이 다른 인허가·등록·가맹 계약에도 반영돼야 하는지 확인"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="세금계산서·사업자 정보 변경 등 후속 절차 확인"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="미신고 시 과태료 등 불이익 확인"></span></p>
<p class="line" data-ph="그 밖에 전달할 내용을 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p><span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 09 직접생산확인 실사 점검표 ───────────────────────── */
  T.push({
    id: 'direct-production-check', stage: 'procure', no: 9,
    name: '직접생산확인 실사 점검표',
    short: '실사 항목별 적합·보완 점검',
    summary: '직접생산확인 신청이나 정기 사후관리 실사를 앞두고 사업장·시설·인력·공정·기록을 항목별로 점검하는 표입니다. 실사 흐름과 서류 준비까지 함께 담았습니다.',
    guide: ['실사는 서류와 현장이 일치하는지가 핵심입니다. 사진과 기록을 같은 기준으로 맞춰 두세요.', '인력은 4대보험 가입내역과 급여 지급 내역이 생산 인력과 맞는지 봅니다.', '공정을 외주에 넘긴 부분이 있으면 범위와 비중을 먼저 정리해 두세요.'],
    keywords: ['직접생산확인', '직생', '실사', '조달', '중소기업', '물품'],
    html: `<h1 class="doc-title">직접생산확인 실사 점검표</h1>
<p class="doc-sub">신청·사후관리 실사 대비 자체 점검</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>업체명</th><td data-ph="기업명"></td><th>대표자</th><td data-ph="성명"></td></tr>
<tr><th>사업자등록번호</th><td data-ph="000-00-00000"></td><th>소재지</th><td data-ph="공장·사업장 주소"></td></tr>
<tr><th>신청 품목</th><td data-ph="물품명·세부품명 번호"></td><th>구분</th><td data-ph="신청 / 정기 사후관리 / 변경"></td></tr>
<tr><th>점검일</th><td>{{today}}</td><th>점검자</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
</tbody></table>
<h2 class="sec">1. 현장 점검</h2>
<table class="grid"><colgroup><col style="width:5%"><col style="width:17%"><col style="width:44%"><col style="width:14%"><col style="width:20%"></colgroup><thead><tr><th>번호</th><th>점검 항목</th><th>확인 내용</th><th>결과</th><th>증빙·비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td>사업장 실재</td><td data-ph="공장 등록 여부, 임차 범위, 간판·표지"></td><td data-ph="적합 / 보완"></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td>시설·설비</td><td data-ph="생산 설비의 보유·가동 상태"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td>생산 인력</td><td data-ph="인원, 4대보험, 급여 지급 내역"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td>공정 운영</td><td data-ph="원자재 투입부터 완제품까지 공정이 사업장 안에서 이뤄지는지"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">5</td><td>원자재·부품</td><td data-ph="매입처, 거래명세서, 재고"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">6</td><td>생산 기록</td><td data-ph="생산일지, 작업지시서, 품질 검사 기록"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">7</td><td>외주·위탁</td><td data-ph="외주 공정 유무와 범위"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">8</td><td>표시·인증</td><td data-ph="제품 표시, 시험성적서, 인증서"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">2. 준비 서류</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="사업자등록증, 공장등록증"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="직접생산확인 신청서(또는 변경신청서)"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="생산 설비 명세와 사진"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="4대보험 가입자 명부, 급여대장"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="원자재 매입 세금계산서, 생산일지"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="시험성적서·인증서 사본"></span></p>
<h2 class="sec">3. 실사 흐름</h2>
<table class="grid"><colgroup><col style="width:8%"><col style="width:30%"><col style="width:22%"><col style="width:20%"><col style="width:20%"></colgroup><thead><tr><th>순서</th><th>단계</th><th>소요</th><th>담당</th><th>예정일</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="신청 접수"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="서류 검토"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="현장 실사"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="결과 통보·보완"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 보완 사항과 종합 의견</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:44%"><col style="width:22%"><col style="width:14%"><col style="width:14%"></colgroup><thead><tr><th>번호</th><th>보완 내용</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p class="line" data-ph="실사 예상 결과와 유의 사항을 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p>점검자 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 10 여성기업·사회적기업 인증 점검표 ───────────────────────── */
  T.push({
    id: 'cert-check', stage: 'procure', no: 10,
    name: '여성기업·사회적기업 인증 점검표',
    short: '기업인증 요건 사전 점검',
    summary: '여성기업 확인이나 사회적기업 인증을 준비할 때 요건을 항목별로 확인하고 증빙과 보완 계획을 정리하는 점검표입니다. 어떤 인증을 준비하는지 표시한 뒤 해당 항목만 쓰면 됩니다.',
    guide: ['같은 표에서 필요한 인증 쪽 항목만 남기고 나머지는 지워 쓰세요.', '요건의 세부 기준과 제출 서류는 신청 연도 공고문을 꼭 확인하세요.', '증빙은 발급일이 오래된 것부터 다시 떼야 합니다.'],
    keywords: ['여성기업', '사회적기업', '인증', '확인서', '점검'],
    html: `<h1 class="doc-title">기업인증 요건 점검표</h1>
<p class="doc-sub">여성기업 확인 · 사회적기업 인증 사전 점검</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>기업·단체명</th><td data-ph="상호 또는 법인명"></td><th>대표자</th><td data-ph="성명"></td></tr>
<tr><th>사업자등록번호</th><td data-ph="000-00-00000"></td><th>소재지</th><td data-ph="주소"></td></tr>
<tr><th>업종</th><td data-ph="업종명"></td><th>설립일</th><td data-ph="날짜"></td></tr>
<tr><th>준비 인증</th><td data-ph="여성기업 확인 / 사회적기업 인증"></td><th>신청 구분</th><td data-ph="신규 / 재확인 / 변경"></td></tr>
<tr><th>점검일</th><td>{{today}}</td><th>점검자</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
</tbody></table>
<h2 class="sec">1. 여성기업 확인 요건</h2>
<table class="grid"><colgroup><col style="width:5%"><col style="width:24%"><col style="width:36%"><col style="width:13%"><col style="width:22%"></colgroup><thead><tr><th>번호</th><th>확인 항목</th><th>확인 내용</th><th>결과</th><th>증빙·비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td>대표자</td><td data-ph="여성 대표자인지"></td><td data-ph="충족 / 보완"></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td>소유·지배</td><td data-ph="여성의 자본금·의결권 비율"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td>기업 형태</td><td data-ph="중소기업 해당 여부, 업종"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td>증빙</td><td data-ph="법인등기사항전부증명서, 주주명부, 사업자등록증"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">2. 사회적기업 인증 요건</h2>
<table class="grid"><colgroup><col style="width:5%"><col style="width:24%"><col style="width:36%"><col style="width:13%"><col style="width:22%"></colgroup><thead><tr><th>번호</th><th>확인 항목</th><th>확인 내용</th><th>결과</th><th>증빙·비고</th></tr></thead><tbody>
<tr><td class="c">1</td><td>조직 형태</td><td data-ph="법인·조합 등 요건에 맞는 형태인지, 정관 확인"></td><td data-ph="충족 / 보완"></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td>유급 근로자</td><td data-ph="고용 인원과 고용 형태"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td>사회적 목적</td><td data-ph="취약계층 고용·서비스 제공 등 실현 내용"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td>수익 사업</td><td data-ph="사업 구조와 매출 비중"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">5</td><td>이윤 배분</td><td data-ph="정관의 배분 제한 조항"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">6</td><td>의사결정 구조</td><td data-ph="근로자·이용자 참여 방식"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">3. 보완 계획</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:40%"><col style="width:22%"><col style="width:14%"><col style="width:18%"></colgroup><thead><tr><th>번호</th><th>보완 내용</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 일정과 종합 의견</h2>
<table class="grid"><colgroup><col style="width:26%"><col style="width:26%"><col style="width:24%"><col style="width:24%"></colgroup><tbody>
<tr><th>공고·접수 시기</th><td data-ph=""></td><th>목표 제출일</th><td data-ph=""></td></tr>
<tr><th>예상 심사 기간</th><td data-ph=""></td><th>담당</th><td data-ph=""></td></tr>
</tbody></table>
<p class="line" data-ph="준비 가능 여부와 중점 보완 사항을 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p>점검자 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 11 협상에 의한 계약 제안 요약서 ───────────────────────── */
  T.push({
    id: 'negotiation-proposal-summary', stage: 'procure', no: 11,
    name: '협상에 의한 계약 제안 요약서',
    short: '제안서 핵심과 평가 항목 한눈에',
    summary: '지자체 등의 협상에 의한 계약 입찰을 준비할 때 공고 조건, 평가 배점, 제안 핵심, 수행 역량, 리스크를 한 장으로 정리하는 요약서입니다.',
    guide: ['평가 배점표를 그대로 옮겨 항목별로 우리 강점을 짝지어 두면 제안서 목차가 잡힙니다.', '가격 평가 비중과 기술 평가 최저 점수를 먼저 확인하세요.', '발표 평가가 있으면 발표 시간과 배점을 일정표에 적어 두세요.'],
    keywords: ['협상에 의한 계약', '입찰', '제안서', '공고', '평가', '용역'],
    html: `<h1 class="doc-title">협상에 의한 계약 제안 요약서</h1>
<p class="doc-sub">공고 조건과 제안 핵심 정리</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사업(용역)명</th><td data-ph="공고에 적힌 사업명"></td><th>공고번호</th><td data-ph=""></td></tr>
<tr><th>발주기관</th><td data-ph="기관명·부서"></td><th>공고일</th><td data-ph=""></td></tr>
<tr><th>사업 예산</th><td data-ph="금액"></td><th>계약 기간</th><td data-ph=""></td></tr>
<tr><th>제출 마감</th><td data-ph="일시"></td><th>발표 평가</th><td data-ph="있음 / 없음, 일시"></td></tr>
<tr><th>제안사</th><td data-ph="상호"></td><th>대표자·담당</th><td data-ph="성명·연락처"></td></tr>
</tbody></table>
<h2 class="sec">1. 공고 핵심 조건</h2>
<table class="grid"><colgroup><col style="width:24%"><col style="width:76%"></colgroup><tbody>
<tr><th>참가 자격</th><td data-ph="면허·등록·실적 등 자격 요건"></td></tr>
<tr><th>제출 서류</th><td data-ph="제안서, 가격 제안서, 실적 증명 등"></td></tr>
<tr><th>평가 방식</th><td data-ph="기술 능력 평가와 가격 평가 배점, 협상 절차"></td></tr>
<tr><th>계약 조건</th><td data-ph="대금 지급, 하자 보수, 과업 변경 등"></td></tr>
</tbody></table>
<h2 class="sec">2. 평가 항목과 대응 전략</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:10%"><col style="width:40%"><col style="width:28%"></colgroup><thead><tr><th>평가 항목</th><th>배점</th><th>우리 강점·제안 방향</th><th>근거 자료</th></tr></thead><tbody>
<tr><td data-ph="사업 이해도"></td><td class="c" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="추진 전략"></td><td class="c" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="수행 조직·인력"></td><td class="c" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="수행 실적"></td><td class="c" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="가격"></td><td class="c" data-ph="0"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">3. 수행 역량</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:18%"><col style="width:14%"><col style="width:46%"></colgroup><thead><tr><th>구분</th><th>명칭·성명</th><th>규모·경력</th><th>역할</th></tr></thead><tbody>
<tr><td>수행 인력</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td>유사 실적 1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td>유사 실적 2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 일정과 리스크</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:18%"><col style="width:38%"><col style="width:22%"></colgroup><thead><tr><th>단계</th><th>기한</th><th>할 일</th><th>담당</th></tr></thead><tbody>
<tr><td data-ph="공고 분석"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="제안서 작성"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="제출·발표"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="협상·계약"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p class="chk"><span class="cb">☐</span> <span data-ph="가격 제안서 작성 기준과 예정가격 확인"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="공동수급·하도급 제한 여부 확인"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="제안서 분량·형식·제출 부수 확인"></span></p>
<p class="line" data-ph="리스크와 대응 방안을 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p>작성 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 12 내용증명 통고서 ───────────────────────── */
  T.push({
    id: 'notice-letter', stage: 'notice', no: 12,
    name: '내용증명 통고서',
    short: '요구 사항과 이행 기한을 분명하게',
    summary: '상대방에게 사실관계와 요구 사항, 이행 기한을 내용증명으로 알리는 통고서입니다. 통고 요지, 사실관계, 요구 사항, 불이행 시 조치 순서로 담았습니다.',
    guide: ['요구 사항은 기한과 함께 한 문장씩 번호를 붙여 적습니다.', '감정이 아니라 날짜와 사실만 적는 것이 효과적입니다.', '보내기 전에 통고 요지를 한 상자로 요약해 두면 상대가 핵심을 바로 봅니다.'],
    keywords: ['내용증명', '통고', '최고', '이행', '요구'],
    html: `<h1 class="doc-title">내 용 증 명</h1>
<p class="doc-sub">통고서</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>발신인</th><td data-ph="성명 또는 상호"></td><th>연락처</th><td data-ph="전화번호"></td></tr>
<tr><th>발신인 주소</th><td colspan="3" data-ph="주소"></td></tr>
<tr><th>수신인</th><td data-ph="성명 또는 상호"></td><th>연락처</th><td data-ph=""></td></tr>
<tr><th>수신인 주소</th><td colspan="3" data-ph="주소"></td></tr>
<tr><th>제목</th><td colspan="3" data-ph="예: ○○대금 지급 및 계약 이행 촉구"></td></tr>
</tbody></table>
<h2 class="sec">1. 통고 요지</h2>
<div class="box"><p class="line" data-ph="이 편지로 요구하는 핵심을 두세 문장으로 적습니다. (예: 귀하는 ○년 ○월 ○일 약정한 ○○을 이행하지 않았으므로, 이 편지를 받은 날부터 14일 안에 이행할 것을 통고합니다.)"></p></div>
<h2 class="sec">2. 사실관계</h2>
<p class="line" data-ph="당사자 관계와 계약·약정 내용을 날짜 순으로 적습니다."></p>
<p class="line" data-ph="지금까지의 경과(연락, 이행 여부, 미이행 내용)를 적습니다."></p>
<h2 class="sec">3. 요구 사항</h2>
<table class="grid"><colgroup><col style="width:7%"><col style="width:57%"><col style="width:36%"></colgroup><thead><tr><th>번호</th><th>요구 내용</th><th>이행 기한</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 불이행 시 조치</h2>
<p class="line" data-ph="기한 안에 이행하지 않으면 취할 조치(계약 해지, 손해배상 청구, 고소·고발, 행정청 신고 등)를 구체적으로 적습니다."></p>
<h2 class="sec">5. 첨부</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="계약서 사본"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="거래 내역·이체 내역"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="대화·문자 캡처"></span></p>
<p>이 내용증명은 위 통고 내용을 수신인에게 알리기 위해 발송합니다.</p>
<p class="center">{{today}}</p>
<div class="sign-block"><p>발신인 <span data-ph="성명 또는 상호"></span> <span class="muted">(서명 또는 날인)</span></p></div>
${FOOT}`
  });

  /* ───────────────────────── 13 사실확인서(진술서) ───────────────────────── */
  T.push({
    id: 'fact-confirmation', stage: 'notice', no: 13,
    name: '사실확인서 (진술서)',
    short: '진술 내용을 육하원칙으로 고정',
    summary: '기관이나 수사기관에 제출할 사실확인서·진술서입니다. 확인인의 신원, 사안의 경위, 육하원칙에 따른 사실 진술, 확인 문항, 증빙 목록을 담았습니다.',
    guide: ['진술은 본인이 직접 겪은 일만 적고, 추측은 추측이라고 표시합니다.', '날짜와 장소, 상대방 이름을 정확히 적을수록 힘이 생깁니다.', '확인인에게 반드시 직접 읽게 하고 서명·날인을 받으세요.'],
    keywords: ['사실확인서', '진술서', '확인', '진술', '증빙'],
    html: `<h1 class="doc-title">사 실 확 인 서</h1>
<p class="doc-sub">진술서 겸용</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>확인인 성명</th><td data-ph="성명"></td><th>생년월일</th><td data-ph="생년월일"></td></tr>
<tr><th>주소</th><td colspan="3" data-ph="확인인 주소"></td></tr>
<tr><th>연락처</th><td data-ph="전화번호"></td><th>직업·관계</th><td data-ph="예: 회사원, 사건 당사자"></td></tr>
<tr><th>사안</th><td colspan="3" data-ph="무슨 일에 관한 확인서인지 적습니다."></td></tr>
</tbody></table>
<h2 class="sec">1. 진술 취지</h2>
<p class="line" data-ph="내가 어떤 일을 직접 보았거나 겪었는지 한두 문장으로 밝힙니다."></p>
<h2 class="sec">2. 사실 진술</h2>
<table class="grid"><colgroup><col style="width:14%"><col style="width:86%"></colgroup><tbody>
<tr><th>언제</th><td data-ph="날짜와 시각"></td></tr>
<tr><th>어디서</th><td data-ph="장소"></td></tr>
<tr><th>누가</th><td data-ph="관련된 사람·단체"></td></tr>
<tr><th>무엇을</th><td data-ph="무슨 일이 있었는지"></td></tr>
<tr><th>어떻게</th><td data-ph="경위와 방법"></td></tr>
<tr><th>그 뒤</th><td data-ph="그 뒤 상황과 현재 상태"></td></tr>
</tbody></table>
<p class="line" data-ph="진술을 이어서 쓸 내용이 있으면 적습니다."></p>
<h2 class="sec">3. 확인 사항</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="위 내용은 본인이 직접 경험한 사실이며 추측을 포함하지 않았습니다."></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="증빙 자료가 있으면 첨부 목록에 적었습니다."></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="허위 진술 시 법적 책임이 있다는 것을 압니다."></span></p>
<h2 class="sec">4. 증빙 자료</h2>
<table class="grid"><colgroup><col style="width:7%"><col style="width:33%"><col style="width:44%"><col style="width:16%"></colgroup><thead><tr><th>번호</th><th>자료명</th><th>내용</th><th>형태</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph="사진 / 문서 / 문자"></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p>위 확인인은 이상의 내용이 사실임을 확인합니다.</p>
<p class="center">{{today}}</p>
<table class="grid sign"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><tbody>
<tr><th>확인인</th><th>진술을 받은 사람</th></tr>
<tr><td><span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></td><td><span data-office="adminName" data-ph="성명"></span> 행정사 <span class="muted">(서명 또는 날인)</span></td></tr>
</tbody></table>
${FOOT}`
  });

  /* ───────────────────────── 14 탄원서 ───────────────────────── */
  T.push({
    id: 'petition', stage: 'notice', no: 14,
    name: '탄원서',
    short: '처분·심의 전 선처를 구하는 글',
    summary: '영업정지·등록취소·허가취소 등 불이익 처분이나 심의를 앞두고, 사정과 정상을 진술해 선처를 구하는 탄원서입니다.',
    guide: ['사실관계 다툼은 따로 두고, 탄원서에는 정상 참작 사유에 집중합니다.', '생계·고용·가족 부양처럼 구체적인 사정을 숫자와 함께 적으세요.', '수신은 처분청의 장 또는 심의위원회로 정확히 적습니다.'],
    keywords: ['탄원서', '선처', '정상', '처분', '감경'],
    html: `<h1 class="doc-title">탄 원 서</h1>
<p class="doc-sub">처분·심의에 대한 선처 호소</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>수신</th><td colspan="3" data-ph="예: ○○시장 귀하 / ○○위원회 귀중"></td></tr>
<tr><th>대상 사건</th><td colspan="3" data-ph="사건번호, 처분·심의 안건명"></td></tr>
<tr><th>탄원인</th><td data-ph="성명 또는 단체명"></td><th>관계</th><td data-ph="본인 / 배우자 / 가족 / 지인"></td></tr>
<tr><th>연락처</th><td data-ph="전화번호"></td><th>주소</th><td data-ph="주소"></td></tr>
</tbody></table>
<h2 class="sec">1. 탄원 취지</h2>
<p class="line" data-ph="누구에 대한 어떤 처분·심의를 앞두고, 어떤 선처를 구하는지 두세 문장으로 적습니다."></p>
<h2 class="sec">2. 탄원 이유</h2>
<h3 class="sub">가. 대상자의 상황</h3>
<p class="line" data-ph="위반·문제의 경위와 반성 정도를 적습니다."></p>
<h3 class="sub">나. 정상 참작 사유</h3>
<table class="grid"><colgroup><col style="width:6%"><col style="width:30%"><col style="width:64%"></colgroup><thead><tr><th>번호</th><th>구분</th><th>내용</th></tr></thead><tbody>
<tr><td class="c">1</td><td>생계·부양</td><td data-ph="부양가족, 수입, 생계 상황"></td></tr>
<tr><td class="c">2</td><td>고용·지역</td><td data-ph="함께 일하는 사람, 지역 기여"></td></tr>
<tr><td class="c">3</td><td>개선 노력</td><td data-ph="시정·보완을 위해 한 일"></td></tr>
<tr><td class="c">4</td><td>초범·성실</td><td data-ph="과거 이력, 성실하게 운영해 온 기간"></td></tr>
</tbody></table>
<h3 class="sub">다. 탄원인의 입장</h3>
<p class="line" data-ph="탄원인이 왜 이 글을 쓰게 되었는지 적습니다."></p>
<h2 class="sec">3. 결론</h2>
<p class="line" data-ph="처분의 감면·유예 또는 선처를 구하는 문장으로 끝맺습니다."></p>
<h2 class="sec">4. 첨부 서류</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="주민등록등본, 가족관계증명서"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="소득·매출 증빙"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="시정 완료 사진·자료"></span></p>
<p class="center">{{today}}</p>
<p class="center">탄원인 <span data-ph="성명 또는 단체명"></span> <span class="muted">(서명 또는 날인)</span></p>
${FOOT}`
  });

  /* ───────────────────────── 15 진정서 ───────────────────────── */
  T.push({
    id: 'complaint-letter', stage: 'remedy', no: 15,
    name: '진정서',
    short: '기관에 조사·시정을 요청하는 글',
    summary: '불법·부당한 행위를 감독기관이나 수사기관에 알리고 조사와 시정을 요청하는 진정서입니다. 피진정인 정보, 진정 취지, 위법 사항, 증거 목록을 담았습니다.',
    guide: ['진정 취지와 요청하는 조치를 먼저 씁니다.', '위법 사항은 사실과 법령을 짝지어 번호를 붙입니다.', '증거는 날짜·경로·캡처 방법까지 적어 두면 조사에 도움이 됩니다.'],
    keywords: ['진정서', '진정', '신고', '민원', '조사', '시정'],
    html: `<h1 class="doc-title">진 정 서</h1>
<p class="doc-sub">조사 및 시정 요청</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>수신 기관</th><td colspan="3" data-ph="예: ○○시청 ○○과 / ○○지방고용노동청"></td></tr>
<tr><th>진정인</th><td data-ph="성명"></td><th>연락처</th><td data-ph="전화번호·이메일"></td></tr>
<tr><th>진정인 주소</th><td colspan="3" data-ph="주소"></td></tr>
<tr><th>피진정인</th><td data-ph="상호 또는 성명"></td><th>대표자</th><td data-ph="성명"></td></tr>
<tr><th>피진정인 소재지</th><td colspan="3" data-ph="주소, 연락처"></td></tr>
</tbody></table>
<h2 class="sec">1. 진정 제목</h2>
<p class="line" data-ph="예: ○○업체의 무등록 ○○ 영업에 관한 진정"></p>
<h2 class="sec">2. 진정 취지</h2>
<div class="box"><p class="line" data-ph="누가, 어떤 행위를 했으니, 조사하여 시정해 달라는 요지를 두세 문장으로 적습니다."></p></div>
<h2 class="sec">3. 진정 이유</h2>
<h3 class="sub">가. 사실 경위</h3>
<p class="line" data-ph="언제 어떤 일이 있었는지 시간 순으로 적습니다."></p>
<h3 class="sub">나. 위법·부당 사항</h3>
<table class="grid"><colgroup><col style="width:6%"><col style="width:34%"><col style="width:36%"><col style="width:24%"></colgroup><thead><tr><th>번호</th><th>행위</th><th>문제되는 점</th><th>관련 규정</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 요청 사항</h2>
<p class="chk"><span class="cb">☐</span> <span data-ph="사실 조사"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="시정 명령 등 행정 조치"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="수사기관 통보"></span></p>
<p class="chk"><span class="cb">☐</span> <span data-ph="처리 결과 회신"></span></p>
<h2 class="sec">5. 증거 자료</h2>
<table class="grid"><colgroup><col style="width:7%"><col style="width:9%"><col style="width:40%"><col style="width:24%"><col style="width:20%"></colgroup><thead><tr><th>번호</th><th>기호</th><th>자료명</th><th>확인 경로</th><th>수집일</th></tr></thead><tbody>
<tr><td class="c">1</td><td class="c">갑 1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td class="c">갑 2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td class="c">갑 3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p class="center">{{today}}</p>
<p class="center">진정인 <span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></p>
${FOOT}`
  });

  /* ───────────────────────── 16 고소장(무자격 대리 등) ───────────────────────── */
  T.push({
    id: 'criminal-complaint', stage: 'remedy', no: 16,
    name: '고소장 (무자격 대리 등)',
    short: '행정사법 위반 등 고소장 기본 틀',
    summary: '무자격 업체의 행정사법 위반 등 형사 고소에 쓰는 고소장 기본 틀입니다. 고소인·피고소인 정보, 죄명, 고소 취지, 범죄사실, 적용 법조, 증거 목록을 담았습니다.',
    guide: ['피고소인의 인적사항과 소재지는 사업자 정보·홈페이지·등기로 확인해 적습니다.', '범죄사실은 날짜·경로·문구를 그대로 인용해 채증 자료와 번호로 연결합니다.', '적용 법조가 확실하지 않으면 예시를 참고해 담당 변호사·수사관에게 확인하세요.'],
    keywords: ['고소장', '고소', '행정사법', '무자격', '대리', '위반'],
    html: `<h1 class="doc-title">고 소 장</h1>
<p class="doc-sub">형사 고소</p>
<table class="grid meta"><colgroup><col style="width:16%"><col style="width:34%"><col style="width:16%"><col style="width:34%"></colgroup><tbody>
<tr><th>고소인</th><td data-ph="성명"></td><th>생년월일</th><td data-ph="생년월일"></td></tr>
<tr><th>고소인 주소</th><td colspan="3" data-ph="주소"></td></tr>
<tr><th>연락처</th><td data-ph="전화번호"></td><th>직업</th><td data-ph="행정사 등"></td></tr>
<tr><th>피고소인</th><td data-ph="법인명 또는 성명"></td><th>대표자</th><td data-ph="성명"></td></tr>
<tr><th>사업자등록번호</th><td data-ph="000-00-00000"></td><th>소재지</th><td data-ph="주소"></td></tr>
<tr><th>연락처</th><td colspan="3" data-ph="전화번호, 홈페이지·블로그 주소"></td></tr>
<tr><th>죄명</th><td colspan="3" data-ph="예: 행정사법 위반(무자격 행정사 업무 수행)"></td></tr>
</tbody></table>
<h2 class="sec">1. 고소 취지</h2>
<div class="box"><p class="line" data-ph="피고소인이 어떤 위법 행위를 했으니 처벌해 달라는 요지를 적습니다."></p></div>
<h2 class="sec">2. 당사자의 관계</h2>
<p class="line" data-ph="고소인이 행정사이고, 피고소인이 어떤 업을 영위하며 고소인과 어떤 관계인지 적습니다."></p>
<h2 class="sec">3. 범죄사실</h2>
<p class="line" data-ph="언제부터 언제까지, 어느 홈페이지·블로그·광고에서, 어떤 문구로 무엇을 대행했는지 구체적으로 적습니다."></p>
<table class="grid"><colgroup><col style="width:7%"><col style="width:18%"><col style="width:45%"><col style="width:14%"><col style="width:16%"></colgroup><thead><tr><th>번호</th><th>일시</th><th>행위와 문구</th><th>매체</th><th>증거</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph="갑 1"></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph="갑 2"></td></tr>
<tr><td class="c">3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph="갑 3"></td></tr>
</tbody></table>
<h3 class="sub">위반 유형 (해당 항목에 표시)</h3>
<p class="chk"><span class="cb">☐</span> 행정기관 제출 서류의 작성 대행&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 행정기관 제출·신청의 대리</p>
<p class="chk"><span class="cb">☐</span> 행정기관 업무상 질의에 대한 답변·감독·보좌&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 상담·자문&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 행정사 명칭 사용</p>
<h2 class="sec">4. 적용 법조</h2>
<p class="line" data-ph="예: 행정사법 제2조(업무), 제3조 및 같은 법 벌칙 규정. 조문 번호는 담당 수사관·변호사와 최종 확인합니다."></p>
<h2 class="sec">5. 증거 목록</h2>
<table class="grid"><colgroup><col style="width:9%"><col style="width:28%"><col style="width:39%"><col style="width:24%"></colgroup><thead><tr><th>기호</th><th>증거명</th><th>증명하려는 사실</th><th>수집일·방법</th></tr></thead><tbody>
<tr><td class="c">갑 1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">갑 2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">갑 3</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">갑 4</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<p>위와 같이 고소하오니 처벌하여 주시기 바랍니다.</p>
<p class="center">{{today}}</p>
<p class="center">고소인 <span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></p>
<p class="center"><strong>○○경찰서장 귀중</strong></p>
${FOOT}`
  });

  /* ───────────────────────── 17 정보공개청구서(초안) ───────────────────────── */
  T.push({
    id: 'foia-request', stage: 'remedy', no: 17,
    name: '정보공개청구서 (초안)',
    short: '공개 요청 정보를 특정해 청구',
    summary: '행정기관에 보유한 정보의 공개를 청구하는 정보공개청구서 초안입니다. 청구인 정보, 청구 정보의 특정, 공개 방법, 처리 기간 확인까지 담았습니다.',
    guide: ['청구 정보는 문서명·생산 연도·담당 부서처럼 특정할 수 있는 단서를 적습니다.', '청구 목적은 적지 않아도 됩니다. 적지 않아도 공개를 거부할 수 없습니다.', '전자파일로 받으면 열람·사본 수수료를 아낄 수 있습니다.'],
    keywords: ['정보공개', '청구서', '공개청구', '행정정보', '초안'],
    html: `<h1 class="doc-title">정보공개 청구서</h1>
<p class="doc-sub">행정정보 공개 청구 초안</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>접수 기관</th><td data-ph="정보를 보유한 행정청"></td><th>청구일</th><td>{{today}}</td></tr>
<tr><th>청구인</th><td data-ph="성명 또는 법인명"></td><th>생년월일·등록번호</th><td data-ph="개인: 생년월일 / 법인: 사업자등록번호"></td></tr>
<tr><th>주소</th><td colspan="3" data-ph="청구인 주소"></td></tr>
<tr><th>연락처</th><td data-ph="전화번호"></td><th>이메일</th><td data-ph="전자파일 수령용 이메일"></td></tr>
</tbody></table>
<h2 class="sec">1. 청구하는 정보의 내용</h2>
<table class="grid"><colgroup><col style="width:22%"><col style="width:78%"></colgroup><tbody>
<tr><th>문서명·정보명</th><td data-ph="예: ○○업 허가 신청 처리 기준 내부 지침"></td></tr>
<tr><th>생산·접수 연도</th><td data-ph="예: 2025년부터 2026년까지"></td></tr>
<tr><th>담당 부서</th><td data-ph="알면 적고, 모르면 비워 둡니다."></td></tr>
<tr><th>특정 단서</th><td data-ph="문서번호, 사건번호, 공고명 등"></td></tr>
</tbody></table>
<h2 class="sec">2. 공개 방법</h2>
<p class="chk"><span class="cb">☐</span> 전자파일(이메일)&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 사본(우편)&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 사본(방문)&nbsp;&nbsp;&nbsp;<span class="cb">☐</span> 열람</p>
<p class="line" data-ph="추가로 원하는 사항(예: 부분 공개 시 비공개 부분 사유 통지)을 적습니다."></p>
<h2 class="sec">3. 청구 취지</h2>
<div class="box"><p class="line" data-ph="위 정보를 정보공개법에 따라 공개해 주십시오. 청구 내용을 명확히 하기 위해 추가 설명이 필요하면 위 연락처로 알려 주십시오."></p></div>
<h2 class="sec">4. 확인 사항</h2>
<p class="chk"><span class="cb">☐</span> 처리 기간: 접수한 날부터 10일 이내(부득이한 경우 10일 범위에서 연장 가능)</p>
<p class="chk"><span class="cb">☐</span> 청구 목적은 기재하지 않아도 된다는 점 확인</p>
<p class="chk"><span class="cb">☐</span> 제3자 관련 정보 등 공개 제한 사유가 있으면 부분 공개를 요청함</p>
<p class="chk"><span class="cb">☐</span> 수수료가 부과될 경우 부담할 의사가 있음</p>
<p class="center">{{today}}</p>
<p class="center">청구인 <span data-ph="성명 또는 법인명"></span> <span class="muted">(서명 또는 날인)</span></p>
${FOOT}`
  });

  /* ───────────────────────── 18 행정심판 청구서 요약표 ───────────────────────── */
  T.push({
    id: 'admin-appeal-summary', stage: 'remedy', no: 18,
    name: '행정심판 청구서 요약표',
    short: '청구 취지와 핵심 쟁점 정리',
    summary: '행정심판을 청구하기 전에 처분 내용, 청구 취지, 위법·부당 사유, 핵심 쟁점, 청구 기간을 한 장에 정리하는 요약표입니다.',
    guide: ['청구 기간(처분이 있음을 안 날부터 90일, 처분이 있은 날부터 180일)을 가장 먼저 확인하세요.', '청구 취지와 이유는 청구서 본문에 그대로 옮길 수 있게 문장으로 적습니다.', '피청구인은 처분을 한 행정청의 명칭으로 정확히 적습니다.'],
    keywords: ['행정심판', '청구서', '요약표', '행정심판위원회', '구제', '처분'],
    html: `<h1 class="doc-title">행정심판 청구서 요약표</h1>
<p class="doc-sub">청구 전 쟁점 정리</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사건명</th><td data-ph="사건 이름"></td><th>작성일</th><td>{{today}}</td></tr>
<tr><th>청구인</th><td data-ph="성명 또는 법인명"></td><th>대리인</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
<tr><th>피청구인</th><td data-ph="처분을 한 행정청"></td><th>재결청</th><td data-ph="관할 행정심판위원회"></td></tr>
<tr><th>처분일</th><td data-ph="날짜"></td><th>처분을 안 날</th><td data-ph="날짜"></td></tr>
</tbody></table>
<h2 class="sec">1. 처분 내용</h2>
<p class="line" data-ph="처분의 종류(영업정지, 등록취소, 불허가 등)와 처분 사유를 적습니다."></p>
<h2 class="sec">2. 청구 취지</h2>
<div class="box"><p class="line" data-ph="예: 피청구인이 청구인에게 한 ○○ 처분을 취소한다. 라는 식으로 결론을 먼저 적습니다."></p></div>
<h2 class="sec">3. 청구 이유와 쟁점</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:22%"><col style="width:34%"><col style="width:38%"></colgroup><thead><tr><th>번호</th><th>쟁점</th><th>청구인 주장</th><th>근거·증빙</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="사실관계 오인"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph="법령 적용 오류"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="재량권 일탈·남용"></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="절차 위반"></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 관련 법령과 증거</h2>
<table class="grid"><colgroup><col style="width:28%"><col style="width:44%"><col style="width:28%"></colgroup><tbody>
<tr><th>관련 법령</th><td data-ph=""></td><td data-ph=""></td></tr>
<tr><th>증거 자료</th><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">5. 기간과 진행</h2>
<p class="chk"><span class="cb">☐</span> 청구 기간 확인: 처분이 있음을 안 날부터 90일, 처분이 있은 날부터 180일 이내</p>
<p class="chk"><span class="cb">☐</span> 심판 방식 확인: 서면 심판 / 구술 심판</p>
<p class="chk"><span class="cb">☐</span> 집행정지 신청 필요 여부 확인</p>
<table class="grid"><colgroup><col style="width:26%"><col style="width:20%"><col style="width:18%"><col style="width:36%"></colgroup><thead><tr><th>단계</th><th>예정일</th><th>담당</th><th>비고</th></tr></thead><tbody>
<tr><td data-ph="청구서 제출"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="답변서 수령"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="심판·재결"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">6. 메모</h2>
<p class="line" data-ph="보완할 점이나 추가로 확인할 내용을 적습니다."></p>
<div class="sign-block"><p>{{today}}</p><p>작성 <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  /* ───────────────────────── 19 창립·정기총회 의사록 ───────────────────────── */
  T.push({
    id: 'assembly-minutes', stage: 'assembly', no: 19,
    name: '비영리단체·협회 창립·정기총회 의사록',
    short: '창립·정기총회 결의 기록',
    summary: '비영리단체나 협회의 창립총회, 정기총회, 임시총회 의사록입니다. 출석 현황, 안건별 의결 결과, 임원 선출, 서명란까지 담았습니다.',
    guide: ['재적 인원, 출석 인원, 위임 인원을 따로 적어 정족수를 확인할 수 있게 합니다.', '안건마다 찬성·반대·기권 수를 숫자로 남기세요.', '의장과 서기가 모두 서명해야 증빙으로 쓸 수 있습니다.'],
    keywords: ['의사록', '창립총회', '정기총회', '협회', '비영리', '회의록'],
    html: `<h1 class="doc-title">의 사 록</h1>
<p class="doc-sub">창립총회 · 정기총회 · 임시총회</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>단체명</th><td data-ph="단체·협회 이름"></td><th>회의 구분</th><td data-ph="창립총회 / 정기총회 / 임시총회"></td></tr>
<tr><th>일시</th><td data-ph="날짜와 시간"></td><th>장소</th><td data-ph="장소"></td></tr>
<tr><th>재적 인원</th><td data-ph="0 명"></td><th>출석·위임</th><td data-ph="출석 0명, 위임 0명"></td></tr>
<tr><th>의장</th><td data-ph="성명"></td><th>서기</th><td data-ph="성명"></td></tr>
</tbody></table>
<h2 class="sec">1. 개의 및 성원 보고</h2>
<p class="line" data-ph="정관상 정족수를 채웠음을 확인하고 개의를 선언한 내용을 적습니다."></p>
<h2 class="sec">2. 안건과 결의</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:20%"><col style="width:38%"><col style="width:12%"><col style="width:12%"><col style="width:12%"></colgroup><thead><tr><th>번호</th><th>안건</th><th>내용</th><th>찬성</th><th>반대</th><th>결과</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph="정관 승인"></td><td data-ph=""></td><td class="c" data-ph="0"></td><td class="c" data-ph="0"></td><td data-ph="가결"></td></tr>
<tr><td class="c">2</td><td data-ph="임원 선출"></td><td data-ph=""></td><td class="c" data-ph="0"></td><td class="c" data-ph="0"></td><td data-ph=""></td></tr>
<tr><td class="c">3</td><td data-ph="사업 계획 승인"></td><td data-ph=""></td><td class="c" data-ph="0"></td><td class="c" data-ph="0"></td><td data-ph=""></td></tr>
<tr><td class="c">4</td><td data-ph="예산·회비 승인"></td><td data-ph=""></td><td class="c" data-ph="0"></td><td class="c" data-ph="0"></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">3. 임원 선출</h2>
<table class="grid"><colgroup><col style="width:18%"><col style="width:22%"><col style="width:22%"><col style="width:20%"><col style="width:18%"></colgroup><thead><tr><th>직위</th><th>성명</th><th>생년월일</th><th>임기</th><th>비고</th></tr></thead><tbody>
<tr><td data-ph="회장"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="부회장"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="총무"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph="감사"></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 기타 논의</h2>
<p class="line" data-ph="안건 외에 오간 이야기와 결정 사항을 적습니다."></p>
<h2 class="sec">5. 폐회</h2>
<p class="line" data-ph="폐회 시각과 선포 내용을 적습니다."></p>
<p>위 의사록이 회의에서 결의된 내용과 다름없음을 확인하고 의장과 서기가 서명한다.</p>
<p class="center">{{today}}</p>
<table class="grid sign"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><tbody>
<tr><th>의장</th><th>서기</th></tr>
<tr><td><span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></td><td><span data-ph="성명"></span> <span class="muted">(서명 또는 날인)</span></td></tr>
</tbody></table>
<p class="doc-foot">첨부: 출석자 명부, 정관 사본, 위임장</p>`
  });

  /* ───────────────────────── 20 사건 진행 보고서·회의록 ───────────────────────── */
  T.push({
    id: 'case-report', stage: 'manage', no: 20,
    name: '사건 진행 보고서·회의록',
    short: '진행 상황과 의사결정 사항 보고',
    summary: '의뢰인에게 보내는 사건 진행 보고서 겸 내부 회의록입니다. 이번 기간의 진행 내용, 예정 일정, 의사결정이 필요한 사항, 회의 기록과 후속 조치를 담았습니다.',
    guide: ['의뢰인이 결정해야 할 일은 따로 표시해 회신 요청을 분명히 합니다.', '일정은 담당과 기한을 꼭 붙여 적습니다.', '회의록에는 결정된 것과 보류된 것을 구분해 적으세요.'],
    keywords: ['진행 보고', '보고서', '회의록', '사건 관리', '진행 상황'],
    html: `<h1 class="doc-title">사건 진행 보고서 · 회의록</h1>
<p class="doc-sub">진행 상황 공유 및 의사결정 요청</p>
<table class="grid meta"><colgroup><col style="width:15%"><col style="width:35%"><col style="width:15%"><col style="width:35%"></colgroup><tbody>
<tr><th>사건명</th><td data-ph="사건 이름"></td><th>보고일</th><td>{{today}}</td></tr>
<tr><th>의뢰인</th><td data-ph="성명 또는 상호"></td><th>담당</th><td><span data-office="adminName" data-ph="성명"></span> 행정사</td></tr>
<tr><th>진행 단계</th><td data-ph="예: 서류 준비 / 접수 완료 / 보완 대응"></td><th>진행률</th><td data-ph="예: 60%"></td></tr>
</tbody></table>
<h2 class="sec">1. 이번 기간 진행 내용</h2>
<table class="grid"><colgroup><col style="width:14%"><col style="width:46%"><col style="width:18%"><col style="width:22%"></colgroup><thead><tr><th>일자</th><th>내용</th><th>담당</th><th>결과</th></tr></thead><tbody>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">2. 현재 상태</h2>
<p class="line" data-ph="지금 어디까지 왔고, 기관의 반응이나 남은 절차를 적습니다."></p>
<h2 class="sec">3. 앞으로의 일정</h2>
<table class="grid"><colgroup><col style="width:16%"><col style="width:46%"><col style="width:18%"><col style="width:20%"></colgroup><thead><tr><th>예정일</th><th>할 일</th><th>담당</th><th>비고</th></tr></thead><tbody>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">4. 의사결정이 필요한 사항</h2>
<table class="grid"><colgroup><col style="width:6%"><col style="width:40%"><col style="width:32%"><col style="width:22%"></colgroup><thead><tr><th>번호</th><th>결정할 내용</th><th>선택지</th><th>회신 기한</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">5. 리스크·이슈</h2>
<p class="line" data-ph="예상되는 문제와 대비 방안을 적습니다."></p>
<h2 class="sec">6. 회의 기록</h2>
<table class="grid"><colgroup><col style="width:20%"><col style="width:80%"></colgroup><tbody>
<tr><th>일시·참석자</th><td data-ph=""></td></tr>
<tr><th>안건</th><td data-ph=""></td></tr>
<tr><th>논의 내용</th><td data-ph=""></td></tr>
<tr><th>결정 사항</th><td data-ph=""></td></tr>
<tr><th>보류 사항</th><td data-ph=""></td></tr>
</tbody></table>
<h2 class="sec">7. 후속 조치</h2>
<table class="grid"><colgroup><col style="width:8%"><col style="width:48%"><col style="width:22%"><col style="width:22%"></colgroup><thead><tr><th>번호</th><th>할 일</th><th>담당</th><th>기한</th></tr></thead><tbody>
<tr><td class="c">1</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
<tr><td class="c">2</td><td data-ph=""></td><td data-ph=""></td><td data-ph=""></td></tr>
</tbody></table>
<div class="sign-block"><p>{{today}}</p><p><span data-office="officeName" data-ph="사무소명"></span> · <span data-office="adminName" data-ph="성명"></span> 행정사</p></div>
${FOOT}`
  });

  window.DOCV_STAGES = STAGES;
  window.DOCV_TEMPLATES = T;
})();
