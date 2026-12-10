// ---------- 유틸 ----------
const $ = (sel) => document.querySelector(sel);
const today = new Date();
const todayNum = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();

function ddayInfo(s) {
  if (s.status === "closed") return { label: "마감", cls: "closed", sort: 99999 };
  s.status가 "open"이고 s.deadlines가 "open"인 경우 {
    const active = s.deadlines.find(d => todayNum >= d[0] && todayNum <= d[1]);
    (활성화된 경우) {
      const end = new Date(String(active[1]).slice(0,4) + "-" + String(active[1]).slice(4,6) + "-" + String(active[1]).slice(6,8));
      const diff = Math.ceil((end - today) / 86400000);
      if (diff <= 5) return { label: "D-" + diff + " 종료임박", cls: "urgent", sort: diff };
      diff가 14 이하이면 { label: "D-" + diff, cls: "soon", sort: diff }를 반환합니다.
      return { label: "모집중 D-" + diff, cls: "open", sort: diff };
    }
  }
  if (s.status === "cycle") return { label: "매년 정기모집", cls: "cycle", sort: 50000 };
  if (s.status === "open") return { label: "모집중", cls: "open", sort: 30000 };
  return { label: "공고 확인", cls: "cycle", sort: 60000 };
}

// ---------- 대응한다 ----------
// 신분에 따라 필요한 입력 필드 숨기기
function applyTargetVisibility() {
  const t = $("#f-target").value;
  const incomeF = $("#field-income");
  const gradeF = $("#field-grade");
  const majorF = $("#field-major");

  // 기본: 모두 보임
  incomeF.style.display = "";
  gradeF.style.display = "";
  majorF.style.display = "";

  if (t === "중고등학생") {
    // 웹페이지의 요소입니다
    incomeF.style.display = "none";
    gradeF.style.display = "none";
    majorF.style.display = "none";
    // 기본 이동 (숨긴 조건이 필터에 영향을 주는 사람)
    $("#f-income").value = "무관";
    $("#f-grade").value = "";
    $("#f-major").value = "무관";
  } else if (t === "사회초년생") {
    // 소중·전공 불필요(소득은 상위 지원 사업에 쓰임)
    gradeF.style.display = "none";
    majorF.style.display = "none";
    $("#f-grade").value = "";
    $("#f-major").value = "무관";
  }
}

함수 matchReasons(s, cond) {
  const reasons = [];
  //
  if (cond.target && cond.target !== "전체") {
    조건의 목표가 포함되지 않은 경우 null을 반환합니다.
    이유.push(cond.target + " 지원 가능");
  }
  // 이론적 구간(장학금 기준이 내적으로 이상이어야 함)
  조건 소득이 "무관"이 아닌 경우 {
    const my = parseInt(cond.income);
    만약 s.incomeMax가 my보다 작으면 null을 반환합니다.
    if (s.incomeMax <= 9) 이유.push("소득 " + my + "구간 조건 충족");
  }
  // 완벽함(장학금 최소 요구 사항 이상이어야 함)
  //, 중고등학생은 확실하게(대학생이) 개입할 수 있도록 돕습니다.
  const SkipGrade = cond.target === "중고등학생" || cond.target === "사회초년생";
  만약 skipGrade가 true이고 cond.grade가 null이 아니면 {
    const g = parsFloat(cond.grade);
    s.gradeMin이 0보다 크면 {
      g가 s.gradeMin보다 작으면 null을 반환합니다.
      이유.push("성적 기준(" + s.gradeMin + " 이상) 해결");
    }
  }
  // 지역(전국 대상이 아닌 동일은 권역 일치 필요)
  if (cond.region && cond.region !== "전체") {
    s.regions.length가 0보다 크면 {
      const myRegion = REGION_MAP[cond.region];
      만약 s.regions.includes(myRegion)이 포함되지 않으면 null을 반환합니다.
      이유.push(cond.region + " 거주·연고 해당");
    }
  }
  // 전공
  조건 장조가 "무관"이 아닌 경우 {
    s.majors.length가 0보다 크면 {
      만약 s.majors에 cond.major가 포함되지 않으면 null을 반환합니다.
      이유.push(cond.major + " 전공대상");
    }
  }
  if (s.status === "open") Reason.push("지금 신청 가능");
  반환 사유;
}

// ---------- 보내 ----------
function cardHTML(s, reasons) {
  const d = ddayInfo(s);
  const tags = s.targets.concat(s.majors, s.regions.length ? s.regions : ["전국"]).slice(0, 4);
  '<div class="card" data-id="' + s.id + '">'를 반환합니다.
    + '<div class="card-top"><h3>' + s.name + '</h3><span class="dday ' + d.cls + '">' + d.label + '</span></div>'
    + '<div class="org">' + s.org + ' · ' + s.category + '</div>'
    + '<div class="amount">💰 ' + s.amount + '</div>'
    + '<div class="period">🗓 ' + s.periodText + '</div>'
    + (reasons ? '<div class="match-reason"><b>✓ 내 조건과 일치</b>' + 이유.slice(0, 3).join(" · ") + '</div>' : '')
    + '<div class="tag-row">' + tags.map(t => '<span class="tag">' + t + '</span>').join('') + '</div>'
    + '</div>';
}

function renderMatch(scroll) {
  const cond = {
    대상: $("#f-target").value,
    소득: $("#f-소득").value,
    등급: $("#f-grade").value,
    영역: $("#f-region").value,
    major: $("#f-major").value
  };
  const results = [];
  장학금.forEach(s => {
    const r = matchReasons(s, cond);
    (r)이면 results.push({ s, r, d: ddayInfo(s) });
  });
  results.sort((a, b) => adsort - bdsort || bsamountValue - asamountValue);
  $("#match-count").textContent = results.length + "개";
  $("#match-result").style.display = "block";
  const box = $("#match-cards");
  box.innerHTML = results.length
    ? results.map(x => cardHTML(xs, xr)).join("")
    : '<div class="empty" style="grid-column:1/-1"><b>조건에 맞춰져 있어요</b>조건을 좀 더 신기해서 다시 찾아보세요. (성적·소득을 \'무관\'으로 인해보기)</div>';
  bindCards(box);
  스크롤이 false가 아닌 경우 $("#match-result").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderList() {
  const kw = $("#search").value.trim();
  const cat = $("#f-cat").value;
  const sort = $("#f-sort").value;
  let list = SCHOLARSHIPS.filter(s => {
    if (cat !== "전체" && s.category !== cat) return false;
    만약 kw가 s.name + s.org + s.description에 kw가 포함되어 있지 않으면 false를 반환합니다.
    true를 반환합니다
  });
  list = list.map(s => ({ s, d: ddayInfo(s) }));
  정렬 결과가 "dday"인 경우, 리스트를 정렬합니다(a, b) => adsort - bdsort);
  그렇지 않고 정렬 결과가 "amount"인 경우, 리스트를 정렬합니다((a, b) => bsamountValue - asamountValue);
  그렇지 않으면 리스트를 정렬합니다((a, b) => bsid - asid);
  $("#list-count").textContent = list.length + "개";
  const box = $("#list-cards");
  box.innerHTML = list.length
    ? list.map(x => cardHTML(xs, null)).join("")
    : '<div class="empty" style="grid-column:1/-1"><b>검색 결과가 있어요</b>다른 키워드로 검색해 보세요.</div>';
  bindCards(box);
}

// ---------- 상세정보 ----------
function bindCards(box) {
  box.querySelectorAll(".card").forEach(c => {
    c.addEventListener("click", () => openModal(parseInt(c.dataset.id)));
  });
}
function openModal(id) {
  const s = SCHOLARSHIPS.find(x => x.id === id);
  if (!s) return;
  const d = ddayInfo(s);
  $("#modal-title").textContent = s.name;
  $("#modal-org").textContent = s.org + " · " + s.category;
  $("#modal-dday").className = "dday " + d.cls;
  $("#modal-dday").textContent = d.label;
  $("#modal-body").innerHTML =
    row("지원 내용", s.amount) + row("신청 기간", s.기간Text)
    + row("지원대상", s.targets.join(", ") + (s.regions.length ? " (" + s.regions.join("/") + " 연고)" : ""))
    + row("지원 자격", s.requirements) + row("장학금 소개", s.description);
  $("#modal-link").href = s.link;
  const q = encodeURIComponent(s.name + "신청");
  $("#modal-fallback").href = "https://search.naver.com/search.naver?query=" + q;
  $("#modal").classList.add("show");
  document.body.style.overflow = "hidden";
}
function row(k, v) { return '<div class="detail-row"><div class="k">' + k + '</div><div>' + v + '</div></div>'; }
function closeModal() { $("#modal").classList.remove("show"); document.body.style.overflow = ""; }

// ---------- 뛰어 ----------
init() 함수 {
  // 지역 셀렉트
  const regionSel = $("#f-region");
  REGION_LIST.forEach(r => {
    const o = document.createElement("option"); o.value = r; o.textContent = r; regionSel.appendChild(o);
  });
  // 전공 셀렉트
  const majorSel = $("#f-major");
  MAJOR_LIST.forEach(m => {
    const o = document.createElement("option"); o.value = m; o.textContent = m; majorSel.appendChild(o);
  });
  // 통계
  $("#stat-total").textContent = SCHOLARSHIPS.length;
  $("#stat-open").textContent = SCHOLARSHIPS.filter(s => s.status === "open").length;
  $("#stat-org").textContent = new Set(SCHOLARSHIPS.map(s => s.org)).size;

  $("#f-target").addEventListener("change", () => { applyTargetVisibility(); });
  applyTargetVisibility(); // 첫 로드 시에도 적용

  $("#btn-match").addEventListener("click", renderMatch);
  $("#btn-reset").addEventListener("click", () => {
    $("#f-target").value = "전체"; $("#f-income").value = "무관";
    $("#f-grade").value = ""; $("#f-region").value = "전체"; $("#f-major").value = "무관";
    applyTargetVisibility();
    renderMatch();
  });
  ["#search", "#f-cat", "#f-sort"].forEach(sel => $(sel).addEventListener("input", renderList));
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  renderList();
  renderMatch(false);
}
document.addEventListener("DOMContentLoaded", init);
