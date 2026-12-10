// ---------- 유틸 ----------
const $ = (sel) => document.querySelector(sel);
const today = new Date();
const todayNum = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();

function ddayInfo(s) {
  if (s.status === "closed") return { label: "마감", cls: "closed", sort: 99999 };
  if (s.status === "open" && s.deadlines) {
    const active = s.deadlines.find(d => todayNum >= d[0] && todayNum <= d[1]);
    if (active) {
      const end = new Date(String(active[1]).slice(0,4) + "-" + String(active[1]).slice(4,6) + "-" + String(active[1]).slice(6,8));
      const diff = Math.ceil((end - today) / 86400000);
      if (diff <= 5) return { label: "D-" + diff + " 마감임박", cls: "urgent", sort: diff };
      if (diff <= 14) return { label: "D-" + diff, cls: "soon", sort: diff };
      return { label: "모집중 D-" + diff, cls: "open", sort: diff };
    }
  }
  if (s.status === "cycle") return { label: "매년 정기모집", cls: "cycle", sort: 50000 };
  if (s.status === "open") return { label: "모집중", cls: "open", sort: 30000 };
  return { label: "공고 확인", cls: "cycle", sort: 60000 };
}

// ---------- 매칭 로직 ----------
// 신분에 따라 필요 없는 입력 필드 숨기기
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
    // 소득구간·평점·전공 불필요
    incomeF.style.display = "none";
    gradeF.style.display = "none";
    majorF.style.display = "none";
    // 값 초기화 (숨긴 조건이 필터에 영향 주지 않도록)
    $("#f-income").value = "무관";
    $("#f-grade").value = "";
    $("#f-major").value = "무관";
  } else if (t === "사회초년생") {
    // 평점·전공 불필요 (소득은 청년 지원사업에 쓰임)
    gradeF.style.display = "none";
    majorF.style.display = "none";
    $("#f-grade").value = "";
    $("#f-major").value = "무관";
  }
}

function matchReasons(s, cond) {
  const reasons = [];
  // 신분
  if (cond.target && cond.target !== "전체") {
    if (!s.targets.includes(cond.target)) return null;
    reasons.push(cond.target + " 지원 가능");
  }
  // 소득구간 (장학금 기준이 내 구간 이상이어야 함)
  if (cond.income && cond.income !== "무관") {
    const my = parseInt(cond.income);
    if (s.incomeMax < my) return null;
    if (s.incomeMax <= 9) reasons.push("소득 " + my + "구간 조건 충족");
  }
  // 성적 (장학금 최소 요구 성적 이상이어야 함)
  // 단, 중고등학생은 성적(대학 평점) 입력 자체가 없으므로 필터 건너뜀
  const skipGrade = cond.target === "중고등학생" || cond.target === "사회초년생";
  if (!skipGrade && cond.grade !== "" && cond.grade !== null) {
    const g = parseFloat(cond.grade);
    if (s.gradeMin > 0) {
      if (g < s.gradeMin) return null;
      reasons.push("성적 기준(" + s.gradeMin + " 이상) 충족");
    }
  }
  // 지역 (전국 대상이 아닌 장학금은 권역 일치 필요)
  if (cond.region && cond.region !== "전체") {
    if (s.regions.length > 0) {
      const myRegion = REGION_MAP[cond.region];
      if (!s.regions.includes(myRegion)) return null;
      reasons.push(cond.region + " 거주·연고 해당");
    }
  }
  // 전공
  if (cond.major && cond.major !== "무관") {
    if (s.majors.length > 0) {
      if (!s.majors.includes(cond.major)) return null;
      reasons.push(cond.major + " 전공 대상");
    }
  }
  if (s.status === "open") reasons.push("지금 신청 가능");
  return reasons;
}

// ---------- 렌더링 ----------
function cardHTML(s, reasons) {
  const d = ddayInfo(s);
  const tags = s.targets.concat(s.majors, s.regions.length ? s.regions : ["전국"]).slice(0, 4);
  return '<div class="card" data-id="' + s.id + '">'
    + '<div class="card-top"><h3>' + s.name + '</h3><span class="dday ' + d.cls + '">' + d.label + '</span></div>'
    + '<div class="org">' + s.org + ' · ' + s.category + '</div>'
    + '<div class="amount">💰 ' + s.amount + '</div>'
    + '<div class="period">🗓 ' + s.periodText + '</div>'
    + (reasons ? '<div class="match-reason"><b>✓ 내 조건과 일치</b>' + reasons.slice(0, 3).join(" · ") + '</div>' : '')
    + '<div class="tag-row">' + tags.map(t => '<span class="tag">' + t + '</span>').join('') + '</div>'
    + '</div>';
}

function renderMatch(scroll) {
  const cond = {
    target: $("#f-target").value,
    income: $("#f-income").value,
    grade: $("#f-grade").value,
    region: $("#f-region").value,
    major: $("#f-major").value
  };
  const results = [];
  SCHOLARSHIPS.forEach(s => {
    const r = matchReasons(s, cond);
    if (r) results.push({ s, r, d: ddayInfo(s) });
  });
  results.sort((a, b) => a.d.sort - b.d.sort || b.s.amountValue - a.s.amountValue);
  $("#match-count").textContent = results.length + "개";
  $("#match-result").style.display = "block";
  const box = $("#match-cards");
  box.innerHTML = results.length
    ? results.map(x => cardHTML(x.s, x.r)).join("")
    : '<div class="empty" style="grid-column:1/-1"><b>조건에 맞는 장학금이 없어요</b>조건을 조금 완화해서 다시 찾아보세요. (성적·소득을 \'무관\'으로 바꿔보기)</div>';
  bindCards(box);
  if (scroll !== false) $("#match-result").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderList() {
  const kw = $("#search").value.trim();
  const cat = $("#f-cat").value;
  const sort = $("#f-sort").value;
  let list = SCHOLARSHIPS.filter(s => {
    if (cat !== "전체" && s.category !== cat) return false;
    if (kw && !(s.name + s.org + s.description).includes(kw)) return false;
    return true;
  });
  list = list.map(s => ({ s, d: ddayInfo(s) }));
  if (sort === "dday") list.sort((a, b) => a.d.sort - b.d.sort);
  else if (sort === "amount") list.sort((a, b) => b.s.amountValue - a.s.amountValue);
  else list.sort((a, b) => b.s.id - a.s.id);
  $("#list-count").textContent = list.length + "개";
  const box = $("#list-cards");
  box.innerHTML = list.length
    ? list.map(x => cardHTML(x.s, null)).join("")
    : '<div class="empty" style="grid-column:1/-1"><b>검색 결과가 없어요</b>다른 키워드로 검색해 보세요.</div>';
  bindCards(box);
}

// ---------- 상세 모달 ----------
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
    row("지원 내용", s.amount) + row("신청 시기", s.periodText)
    + row("지원 대상", s.targets.join(", ") + (s.regions.length ? " (" + s.regions.join("/") + " 연고)" : ""))
    + row("지원 자격", s.requirements) + row("장학금 소개", s.description);
  $("#modal-link").href = s.link;
  const q = encodeURIComponent(s.name + " 신청");
  $("#modal-fallback").href = "https://search.naver.com/search.naver?query=" + q;
  $("#modal").classList.add("show");
  document.body.style.overflow = "hidden";
}
function row(k, v) { return '<div class="detail-row"><div class="k">' + k + '</div><div>' + v + '</div></div>'; }
function closeModal() { $("#modal").classList.remove("show"); document.body.style.overflow = ""; }

// ---------- 초기화 ----------
function init() {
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
