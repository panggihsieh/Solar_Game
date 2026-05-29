const data = window.solarDashboardData;

const state = {
  selectedMonth: data.monthly[0],
  day: 1,
  budget: 12000,
  panels: 4,
  batteryLevel: 28,
  batteryCapacity: 42,
  efficiency: 82,
  satisfaction: 86,
  totalGenerated: 0,
  totalUsage: 0,
  billSaved: 0,
  carbonSaved: 0,
  log: [],
  finished: false,
  quizIndex: 0,
  quizScore: 0,
  quizCorrect: 0,
  quizStreak: 0,
  quizAnswered: false,
  quizSelected: null,
  quizItems: [],
  quizStarted: false,
  quizTimeLeft: 60,
  quizEndReason: "",
  quizFinalDetail: "",
  quizFinished: false,
};

const weatherPlan = [
  { name: "晴天", key: "sunny", factor: 1.25, icon: "晴", event: "晨間日照穩定" },
  { name: "陰天", key: "cloudy", factor: 0.82, icon: "陰", event: "午後雲層變厚" },
  { name: "晴天", key: "sunny", factor: 1.18, icon: "晴", event: "午餐尖峰用電提高" },
  { name: "雨天", key: "rain", factor: 0.48, icon: "雨", event: "雷陣雨壓低發電" },
  { name: "晴天", key: "sunny", factor: 1.32, icon: "晴", event: "操場活動用電增加" },
  { name: "陰天", key: "cloudy", factor: 0.78, icon: "陰", event: "面板落塵警報" },
  { name: "晴天", key: "sunny", factor: 1.2, icon: "晴", event: "最後衝刺日" },
];

const actions = [
  {
    id: "panel",
    icon: "板",
    title: "安裝太陽能板",
    text: "提高每日發電能力。",
    cost: 3000,
    apply() {
      state.panels += 1;
      state.budget -= 3000;
      state.satisfaction += 1;
      return "新增一組太陽能板，之後晴天能捕捉更多日照。";
    },
  },
  {
    id: "battery",
    icon: "電",
    title: "升級電池",
    text: "提高儲能容量，雨天更穩。",
    cost: 2400,
    apply() {
      state.batteryCapacity += 22;
      state.batteryLevel += 8;
      state.budget -= 2400;
      return "電池容量提升，白天多出的電比較不會浪費。";
    },
  },
  {
    id: "saving",
    icon: "省",
    title: "推動節電活動",
    text: "降低今日用電，但滿意度小降。",
    cost: 600,
    apply() {
      state.budget -= 600;
      state.satisfaction -= 5;
      return "班級開始節電挑戰，用電需求下降，但大家需要一點適應時間。";
    },
  },
  {
    id: "repair",
    icon: "修",
    title: "維修清潔設備",
    text: "恢復效率，適合 PR 下滑時使用。",
    cost: 1600,
    apply() {
      state.budget -= 1600;
      state.efficiency += 9;
      state.satisfaction += 2;
      return "面板清潔與逆變器檢查完成，系統效率回升。";
    },
  },
];

const quizQuestions = [
  {
    question: "太陽能板主要把哪一種能量轉成電能？",
    options: ["陽光中的光能", "風的動能", "地下熱能", "水流位能"],
    answer: 0,
    note: "太陽能板利用光伏效應，把光能轉成直流電，再由逆變器轉成校園可用的交流電。",
  },
  {
    question: "同樣是晴天，為什麼太陽能板太熱時效率可能下降？",
    options: ["高溫會讓面板輸出效率降低", "陽光會被電池全部吸走", "電線會停止導電", "逆變器會把電變成熱水"],
    answer: 0,
    note: "太陽能板需要陽光，但面板溫度過高時，輸出效率通常會下降。",
  },
  {
    question: "PR 值可以用來觀察太陽能系統的什麼狀態？",
    options: ["實際發電效率是否健康", "學校今天有幾節課", "太陽能板顏色深淺", "每位學生的用電量"],
    answer: 0,
    note: "PR 是 Performance Ratio，可協助判斷系統把日照轉成電力的效率是否穩定。",
  },
  {
    question: "下雨或陰天時，最適合搭配哪一種設備維持供電穩定？",
    options: ["儲能電池", "更多黑板", "操場跑道", "飲水機濾心"],
    answer: 0,
    note: "儲能電池能把日照好時多出的電存起來，在發電較弱時支援用電。",
  },
  {
    question: "如果太陽能板表面有灰塵或落葉，最可能造成什麼影響？",
    options: ["遮住部分陽光，發電效率變差", "自動增加發電量", "讓電池容量變大", "讓天氣變晴"],
    answer: 0,
    note: "遮蔭、灰塵與落葉會減少面板接收光線，定期清潔與巡檢很重要。",
  },
  {
    question: "學校白天使用太陽能發電，最直接的好處是什麼？",
    options: ["減少向電網購電並降低碳排", "讓所有教室不用開燈", "讓雨天不會下雨", "讓電器永遠不故障"],
    answer: 0,
    note: "白天發電可供校園即時使用，降低電費，也能減少部分碳排放。",
  },
];

const quizTimeLimit = 60;
let quizTimer = null;

function fmt(value) {
  return Math.round(value).toLocaleString("zh-TW");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function scrollToTarget(target) {
  document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderDashboard() {
  const total = data.monthly.reduce((sum, month) => sum + month.energy, 0);
  const avgPr = data.monthly.reduce((sum, month) => sum + month.pr, 0) / data.monthly.length;
  const best = data.monthly.reduce((winner, month) => month.energy > winner.energy ? month : winner, data.monthly[0]);
  document.getElementById("total-energy").textContent = fmt(total);
  document.getElementById("average-pr").textContent = `${avgPr.toFixed(2)}%`;
  document.getElementById("best-month").textContent = best.month;
  document.getElementById("best-month-energy").textContent = `${fmt(best.energy)} kWh`;
  renderEnergyChart();
  renderPrChart();
  renderMonthDetail(data.monthly[0]);
}

function renderEnergyChart() {
  const chart = document.getElementById("energy-chart");
  const max = Math.max(...data.monthly.map(month => month.energy));
  chart.innerHTML = data.monthly.map(month => {
    const height = Math.max(18, (month.energy / max) * 100);
    const selected = month.month === state.selectedMonth.month ? " is-selected" : "";
    return `<button class="bar${selected}" type="button" style="height:${height}%" data-month="${month.month}" title="${month.month} ${fmt(month.energy)} kWh">${month.month.slice(5)}</button>`;
  }).join("");
}

function renderPrChart() {
  const svg = document.getElementById("pr-chart");
  const width = 760;
  const height = 260;
  const pad = 34;
  const minPr = 68;
  const maxPr = 90;
  const points = data.monthly.map((month, index) => {
    const x = pad + index * ((width - pad * 2) / (data.monthly.length - 1));
    const y = height - pad - ((month.pr - minPr) / (maxPr - minPr)) * (height - pad * 2);
    return { x, y, month };
  });
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  svg.innerHTML = `
    <path d="${path}" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
    ${points.map(point => `<circle cx="${point.x}" cy="${point.y}" r="6" fill="#58d68d"><title>${point.month.month} PR ${point.month.pr}%</title></circle>`).join("")}
    ${points.map(point => `<text x="${point.x}" y="244" text-anchor="middle" fill="#b9ccda" font-size="12">${point.month.month.slice(5)}</text>`).join("")}
  `;
}

function renderMonthDetail(month) {
  state.selectedMonth = month;
  document.getElementById("selected-month").textContent = month.month;
  document.getElementById("detail-energy").textContent = `${fmt(month.energy)} kWh`;
  document.getElementById("detail-yield").textContent = `${month.yield} kWh/kWp`;
  document.getElementById("detail-irradiance").textContent = month.irradiance;
  document.getElementById("detail-temp").textContent = `${month.temp} °C`;
  document.getElementById("detail-note").textContent = month.note;
  document.getElementById("solar-status").textContent = month.irradiance >= 130 ? "日照強" : month.irradiance >= 105 ? "日照穩定" : "日照偏低";
  document.getElementById("pr-status").textContent = month.pr >= 82 ? "高效率" : month.pr >= 78 ? "效率穩定" : "需維護";
  document.querySelectorAll("[data-month]").forEach(button => {
    button.classList.toggle("is-selected", button.dataset.month === month.month);
  });
}

function currentWeather() {
  return weatherPlan[state.day - 1] || weatherPlan[weatherPlan.length - 1];
}

function renderGame() {
  const weather = currentWeather();
  const visual = document.getElementById("weather-visual");
  visual.className = `game-sky weather-${weather.key}`;
  document.getElementById("game-day").textContent = `第 ${Math.min(state.day, 7)} 天 / 7`;
  document.getElementById("game-weather").textContent = weather.name;
  document.getElementById("game-event").textContent = weather.event;
  document.getElementById("budget").textContent = `$${fmt(state.budget)}`;
  document.getElementById("battery").textContent = `${Math.round(state.batteryLevel)}%`;
  document.getElementById("efficiency").textContent = `${Math.round(state.efficiency)}%`;
  document.getElementById("satisfaction").textContent = `${Math.round(state.satisfaction)}%`;
  document.getElementById("total-generated").textContent = `${fmt(state.totalGenerated)} kWh`;
  document.getElementById("carbon-saved").textContent = `${fmt(state.carbonSaved)} kg`;
  document.getElementById("battery-fill").style.height = `${clamp(state.batteryLevel, 0, 100)}%`;
  document.getElementById("panel-field").innerHTML = Array.from({ length: clamp(state.panels, 3, 8) }, () => "<span></span>").join("");

  document.getElementById("action-list").innerHTML = actions.map(action => {
    const disabled = state.finished || state.budget < action.cost;
    return `
      <button class="action-card" type="button" data-action="${action.id}" ${disabled ? "disabled" : ""}>
        <span class="action-icon">${action.icon}</span>
        <span><strong>${action.title}</strong><span>${action.text}</span></span>
        <span class="action-cost">$${fmt(action.cost)}</span>
      </button>
    `;
  }).join("");
}

function playTurn(actionId) {
  if (state.finished) return;
  const action = actions.find(item => item.id === actionId);
  if (!action || state.budget < action.cost) return;

  const weather = currentWeather();
  const actionText = action.apply();
  const savingMode = action.id === "saving";
  const eventDemand = weather.event.includes("用電") ? 130 : 0;
  const weatherWear = weather.key === "rain" ? 4 : weather.key === "cloudy" ? 2 : 1;
  const heatLoss = weather.key === "sunny" && state.day >= 5 ? 3 : 0;
  const baseGeneration = state.panels * 28 * weather.factor;
  const generated = baseGeneration * (state.efficiency / 100);
  const usage = (savingMode ? 420 : 500) + eventDemand;
  const surplus = Math.max(0, generated - usage * 0.38);
  const stored = Math.min(state.batteryCapacity - state.batteryLevel, surplus * 0.14);
  const batterySupport = Math.min(state.batteryLevel, Math.max(0, usage * 0.1 - generated * 0.04));
  const saved = generated * 4.2 + batterySupport * 9;
  const carbon = generated * 0.495;

  state.batteryLevel = clamp(state.batteryLevel + stored - batterySupport, 0, state.batteryCapacity);
  state.efficiency = clamp(state.efficiency - weatherWear - heatLoss, 54, 98);
  state.satisfaction = clamp(state.satisfaction + (generated > usage * 0.32 ? 2 : -4), 0, 100);
  state.totalGenerated += generated;
  state.totalUsage += usage;
  state.billSaved += saved;
  state.carbonSaved += carbon;

  const report = `第 ${state.day} 天 ${weather.name}。${actionText} 今日發電 ${fmt(generated)} kWh、用電 ${fmt(usage)} kWh，節省電費約 $${fmt(saved)}，減碳 ${fmt(carbon)} kg。`;
  state.log.push(report);
  document.getElementById("day-report").textContent = report;

  if (state.day >= 7) {
    finishGame();
  } else {
    state.day += 1;
  }
  renderGame();
}

function finishGame() {
  state.finished = true;
  const energyScore = clamp((state.totalGenerated / 850) * 35, 0, 35);
  const carbonScore = clamp((state.carbonSaved / 420) * 25, 0, 25);
  const satisfactionScore = clamp((state.satisfaction / 100) * 20, 0, 20);
  const budgetScore = clamp((state.budget / 12000) * 20, 0, 20);
  const score = Math.round(energyScore + carbonScore + satisfactionScore + budgetScore);
  const title = score >= 85 ? "低碳校園達人" : score >= 70 ? "穩定能源隊長" : "還有進步空間";
  document.getElementById("final-title").textContent = title;
  document.getElementById("final-score").textContent = score;
  document.getElementById("final-summary").textContent = `7 天累積發電 ${fmt(state.totalGenerated)} kWh，減碳 ${fmt(state.carbonSaved)} kg，節省電費約 $${fmt(state.billSaved)}。這次策略讓學生看到發電、儲能、節電與預算需要一起平衡。`;
  document.getElementById("result-panel").hidden = false;
}

function resetGame() {
  Object.assign(state, {
    day: 1,
    budget: 12000,
    panels: 4,
    batteryLevel: 28,
    batteryCapacity: 42,
    efficiency: 82,
    satisfaction: 86,
    totalGenerated: 0,
    totalUsage: 0,
    billSaved: 0,
    carbonSaved: 0,
    log: [],
    finished: false,
  });
  document.getElementById("result-panel").hidden = true;
  document.getElementById("day-report").textContent = "選擇今天的行動，讓校園能源系統開始運轉。";
  renderGame();
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function buildQuizItems() {
  return shuffle(quizQuestions).map(question => {
    const options = shuffle(question.options.map((text, index) => ({
      text,
      correct: index === question.answer,
    })));
    return {
      question: question.question,
      note: question.note,
      options: options.map(option => option.text),
      answer: options.findIndex(option => option.correct),
    };
  });
}

function currentQuiz() {
  return state.quizItems[state.quizIndex];
}

function quizTitle() {
  if (!state.quizFinished) {
    if (state.quizStreak >= 3) return "連勝充能中";
    if (state.quizCorrect >= 2) return "綠能隊員";
    return state.quizStarted ? "搶分進行中" : "等待挑戰";
  }
  if (state.quizScore >= 650) return "低碳校園達人";
  if (state.quizScore >= 450) return "綠能隊長";
  if (state.quizScore >= 250) return "太陽能新手";
  return "再挑戰一次";
}

function stopQuizTimer() {
  if (quizTimer) {
    clearInterval(quizTimer);
    quizTimer = null;
  }
}

function startQuizTimer() {
  if (state.quizStarted || state.quizFinished) return;
  state.quizStarted = true;
  quizTimer = setInterval(() => {
    state.quizTimeLeft -= 1;
    if (state.quizTimeLeft <= 0) {
      finishQuiz("時間到！");
    } else {
      renderQuiz();
    }
  }, 1000);
}

function finishQuiz(reason, detail = "") {
  state.quizFinished = true;
  state.quizAnswered = true;
  state.quizEndReason = reason;
  state.quizFinalDetail = detail;
  stopQuizTimer();
  renderQuiz();
}

function renderQuiz() {
  const quiz = currentQuiz();
  const total = state.quizItems.length;
  const remaining = Math.max(total - state.quizIndex - (state.quizAnswered ? 1 : 0), 0);
  const bonus = 1 + Math.min(state.quizStreak, 3) * 0.25;

  document.getElementById("quiz-step").textContent = `第 ${Math.min(state.quizIndex + 1, total)} 題 / ${total}`;
  document.getElementById("quiz-streak").textContent = `連續答對 ${state.quizStreak} 題`;
  document.getElementById("quiz-title").textContent = quizTitle();
  document.getElementById("quiz-score").textContent = state.quizScore;
  document.getElementById("quiz-correct").textContent = state.quizCorrect;
  document.getElementById("quiz-remaining").textContent = remaining;
  document.getElementById("quiz-bonus").textContent = `x${bonus.toFixed(2).replace(".00", "")}`;
  document.getElementById("quiz-time").textContent = `${state.quizTimeLeft} 秒`;
  document.getElementById("next-quiz").disabled = !state.quizAnswered || state.quizFinished;

  if (state.quizFinished) {
    document.getElementById("quiz-question").textContent = "挑戰完成！";
    document.getElementById("quiz-options").innerHTML = "";
    const detail = state.quizFinalDetail ? `${state.quizFinalDetail} ` : "";
    document.getElementById("quiz-feedback").textContent = `${detail}${state.quizEndReason} 你答對 ${state.quizCorrect} 題，總分 ${state.quizScore}，稱號是「${quizTitle()}」。再挑戰一次可以練習更快抓住太陽能重點。`;
    return;
  }

  document.getElementById("quiz-question").textContent = quiz.question;
  document.getElementById("quiz-options").innerHTML = quiz.options.map((option, index) => {
    const classes = ["quiz-option"];
    if (state.quizAnswered && index === quiz.answer) classes.push("correct");
    if (state.quizAnswered && index === state.quizSelected && index !== quiz.answer) classes.push("wrong");
    return `<button class="${classes.join(" ")}" type="button" data-quiz-option="${index}" ${state.quizAnswered ? "disabled" : ""}>${option}</button>`;
  }).join("");

  if (!state.quizAnswered) {
    document.getElementById("quiz-feedback").textContent = state.quizStarted ? "快選答案，維持連勝加成。" : "選一個答案啟動 60 秒搶答。";
  }
}

function answerQuiz(optionIndex) {
  if (state.quizAnswered || state.quizFinished) return;

  startQuizTimer();
  const quiz = currentQuiz();
  const isCorrect = optionIndex === quiz.answer;
  const bonus = 1 + Math.min(state.quizStreak, 3) * 0.25;
  let feedback = "";

  state.quizAnswered = true;
  state.quizSelected = optionIndex;
  if (isCorrect) {
    const points = Math.round(100 * bonus);
    state.quizScore += points;
    state.quizCorrect += 1;
    state.quizStreak += 1;
    feedback = `答對了，得到 ${points} 分。${quiz.note}`;
  } else {
    state.quizStreak = 0;
    feedback = `這題答錯了。正確答案是「${quiz.options[quiz.answer]}」。${quiz.note}`;
  }
  document.getElementById("quiz-feedback").textContent = feedback;

  if (state.quizIndex === state.quizItems.length - 1) {
    finishQuiz("題目完成！", feedback);
    return;
  }
  renderQuiz();
}

function nextQuiz() {
  if (!state.quizAnswered || state.quizFinished) return;
  state.quizIndex += 1;
  state.quizAnswered = false;
  state.quizSelected = null;
  renderQuiz();
}

function resetQuiz() {
  stopQuizTimer();
  Object.assign(state, {
    quizIndex: 0,
    quizScore: 0,
    quizCorrect: 0,
    quizStreak: 0,
    quizAnswered: false,
    quizSelected: null,
    quizItems: buildQuizItems(),
    quizStarted: false,
    quizTimeLeft: quizTimeLimit,
    quizEndReason: "",
    quizFinalDetail: "",
    quizFinished: false,
  });
  renderQuiz();
}

document.addEventListener("click", event => {
  const scrollButton = event.target.closest("[data-scroll-target]");
  if (scrollButton) {
    scrollToTarget(scrollButton.dataset.scrollTarget);
  }

  const bar = event.target.closest("[data-month]");
  if (bar) {
    const month = data.monthly.find(item => item.month === bar.dataset.month);
    if (month) renderMonthDetail(month);
  }

  const action = event.target.closest("[data-action]");
  if (action) {
    playTurn(action.dataset.action);
  }

  const quizOption = event.target.closest("[data-quiz-option]");
  if (quizOption) {
    answerQuiz(Number(quizOption.dataset.quizOption));
  }
});

document.getElementById("restart-game").addEventListener("click", resetGame);
document.getElementById("restart-quiz").addEventListener("click", resetQuiz);
document.getElementById("next-quiz").addEventListener("click", nextQuiz);

renderDashboard();
renderGame();
resetQuiz();
