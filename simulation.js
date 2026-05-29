const weatherPlan = [
  { name: "晴天", icon: "晴", className: "", factor: 1.24, demand: 680, effect: "午間用電偏高", event: "櫻晴日", eventText: "日照穩定，適合衝發電。", tip: "小南：今天陽光很好，可以先把發電基礎打起來。", goal: "供電率達 88%", targetCoverage: 0.88 },
  { name: "多雲", icon: "雲", className: "cloudy", factor: 0.86, demand: 650, effect: "發電波動，需要儲能", event: "薄雲日", eventText: "雲層讓發電變不穩，保留電池會更安心。", tip: "小南：雲來了，今天要注意電池和供電穩定。", goal: "保留 25% 電池", targetBattery: 25 },
  { name: "晴熱", icon: "熱", className: "hot", factor: 1.08, demand: 720, effect: "高溫讓效率下降", event: "夏制服熱日", eventText: "日照強但板面變熱，設備健康會更快下降。", tip: "小南：熱天不只看太陽，設備健康也很重要。", goal: "設備健康達 78%", targetHealth: 78 },
  { name: "雨天", icon: "雨", className: "rainy", factor: 0.52, demand: 610, effect: "發電偏低，可靠度受考驗", event: "雨鞋日", eventText: "雨天發電下降，儲能和節電會決定今天穩不穩。", tip: "小南：雨天要靠之前存下來的電撐住喔。", goal: "供電率達 70%", targetCoverage: 0.7 },
  { name: "大晴", icon: "光", className: "", factor: 1.18, demand: 700, effect: "適合大量發電與充電", event: "校園節能挑戰", eventText: "全校響應節能，今天節電行動效果更好。", tip: "小南：大家都願意幫忙，節電活動今天很划算。", savingBoost: 25, goal: "電池增加 8%", targetChargeGain: 8 },
  { name: "陰天", icon: "陰", className: "cloudy", factor: 0.82, demand: 690, effect: "維護不足會拖累效率", event: "面板落塵", eventText: "屋頂面板有落塵，若不清潔會拖累可靠度。", tip: "小南：設備狀態下降時，維修會比硬加板更有效。", healthPenalty: 4, goal: "可靠度達 80%", targetReliability: 80 },
  { name: "成果日", icon: "冠", className: "", factor: 1.28, demand: 780, effect: "校園展示，滿意度很重要", event: "校園能源發表日", eventText: "最終挑戰！用電需求提高，前六天的準備會一起結算。", tip: "小南：最後一天到了，穩定供電和滿意度都要顧到。", goal: "滿意度達 82%", targetSatisfaction: 82 },
];

const actions = {
  panel: {
    title: "加裝太陽能板",
    cost: 22,
    apply(state) {
      state.panelLevel += 1;
      state.health -= 3;
      state.reliability -= 2;
      return "屋頂容量提升，晴天收益更高，但後續更需要維護。";
    },
  },
  battery: {
    title: "擴充儲能系統",
    cost: 18,
    apply(state) {
      state.battery = Math.min(100, state.battery + 24);
      state.reliability += 4;
      return "儲能增加，陰雨天比較不怕供電缺口。";
    },
  },
  saving: {
    title: "推動節電挑戰",
    cost: 0,
    apply(state) {
      state.demandCut = 90 + (todayWeather().savingBoost ?? 0);
      state.satisfaction -= 5;
      state.reputation += 3;
      return "用電需求降低，學生也學到節能，但舒適度稍微下降。";
    },
  },
  repair: {
    title: "巡檢與清潔",
    cost: 14,
    apply(state) {
      state.health = Math.min(100, state.health + 16);
      state.reliability = Math.min(100, state.reliability + 12);
      return "清潔面板並檢查線路，效率與可靠度回升。";
    },
  },
  education: {
    title: "能源教育活動",
    cost: 10,
    apply(state) {
      state.satisfaction = Math.min(100, state.satisfaction + 8);
      state.reputation = Math.min(100, state.reputation + 12);
      state.demandCut = 35;
      return "師生更理解能源調度，支持度上升，也願意一起省電。";
    },
  },
};

const initialState = {
  day: 1,
  budget: 100,
  battery: 35,
  health: 82,
  reliability: 84,
  satisfaction: 86,
  reputation: 50,
  panelLevel: 1,
  demandCut: 0,
  goalStreak: 0,
  missionBadges: 0,
  totalGeneration: 0,
  totalSavings: 0,
  totalCarbon: 0,
  finished: false,
};

let state = { ...initialState };

const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat("zh-TW");
const COIN_VALUE_TWD = 1000;
const animatedIds = [
  "budget-label",
  "battery-label",
  "health-label",
  "reliability-label",
  "satisfaction-label",
  "total-generation",
  "total-savings",
  "total-carbon",
  "today-demand",
  "reputation-label",
  "badges-label",
  "daily-goal",
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatCoins(value, digits = 0) {
  return `🪙${Number(value).toFixed(digits)} 枚`;
}

function formatPercent(value) {
  return `${value}%`;
}

function twdToCoins(value) {
  return value / COIN_VALUE_TWD;
}

function todayWeather() {
  return weatherPlan[state.day - 1] ?? weatherPlan[weatherPlan.length - 1];
}

function renderDayTrack() {
  $("day-track").innerHTML = weatherPlan.map((_, index) => {
    const day = index + 1;
    const active = day === Math.min(state.day, 7) ? " is-active" : "";
    return `<span class="day-dot${active}">${day}</span>`;
  }).join("");
}

function updateRoofPanels() {
  const count = clamp(4 + state.panelLevel, 5, 10);
  $("roof-panels").innerHTML = Array.from({ length: count }, () => "<span></span>").join("");
}

function setText(id, value) {
  const element = $(id);
  const nextValue = String(value);
  if (animatedIds.includes(id) && element.textContent && element.textContent !== nextValue) {
    element.classList.remove("is-pop");
    void element.offsetWidth;
    element.classList.add("is-pop");
  }
  element.textContent = nextValue;
}

function getWarnings() {
  const warnings = [];
  if (state.budget < 20) warnings.push("金幣緊張");
  if (state.battery < 20) warnings.push("儲能不足");
  if (state.health < 55) warnings.push("設備需要維修");
  if (state.satisfaction < 60) warnings.push("校園滿意度下降");
  if (state.reliability < 60) warnings.push("供電可靠度偏低");
  return warnings;
}

function updateWarnings() {
  const warnings = getWarnings();
  const panel = $("warning-panel");
  panel.textContent = warnings.length ? `警示：${warnings.join("、")}` : "目前資源穩定。";
  panel.classList.toggle("has-warning", warnings.length > 0);
  return warnings;
}

function setStageMood(weather, warnings) {
  const stage = $("campus-stage");
  stage.classList.toggle("weather-hot", weather.className === "hot");
  stage.classList.toggle("weather-rainy", weather.className === "rainy");
  stage.classList.toggle("weather-cloudy", weather.className === "cloudy");
  stage.classList.toggle("is-alert", warnings.length > 0);
}

function actionFeedback(actionKey) {
  const stage = $("campus-stage");
  const className = `feedback-${actionKey}`;
  stage.classList.add(className);
  window.setTimeout(() => stage.classList.remove(className), 850);
}

function updateUi() {
  const weather = todayWeather();

  setText("day-number", Math.min(state.day, 7));
  setText("weather-icon", weather.icon);
  setText("weather-name", weather.name);
  setText("weather-effect", weather.effect);
  setText("event-title", weather.event);
  setText("event-text", weather.eventText);
  setText("nanami-tip", weather.tip);
  $("sky-symbol").className = `sun-or-cloud ${weather.className === "hot" ? "" : weather.className}`.trim();

  setText("budget-label", formatCoins(state.budget));
  $("budget-meter").value = state.budget;
  setText("battery-label", formatPercent(state.battery));
  $("battery-meter").value = state.battery;
  setText("health-label", formatPercent(state.health));
  $("health-meter").value = state.health;
  setText("reliability-label", formatPercent(state.reliability));
  $("reliability-meter").value = state.reliability;
  setText("satisfaction-label", formatPercent(state.satisfaction));
  $("satisfaction-meter").value = state.satisfaction;

  setText("daily-goal", state.finished ? "挑戰完成" : weather.goal);
  setText("streak-label", `連續達標 ${state.goalStreak} 天`);
  setText("badges-label", state.missionBadges);
  setText("reputation-label", state.reputation);
  setText("total-generation", fmt.format(Math.round(state.totalGeneration)));
  setText("total-savings", formatCoins(twdToCoins(state.totalSavings), 1));
  setText("total-carbon", fmt.format(Math.round(state.totalCarbon)));
  setText("today-demand", state.finished ? "--" : fmt.format(Math.max(420, weather.demand - state.demandCut)));

  renderDayTrack();
  updateRoofPanels();
  const warnings = updateWarnings();
  setStageMood(weather, warnings);

  document.querySelectorAll(".action-card").forEach((button) => {
    const action = actions[button.dataset.action];
    button.disabled = state.finished || state.budget < action.cost;
  });
}

function isGoalMet(weather, coverage, batteryGain) {
  if (weather.targetCoverage) return coverage >= weather.targetCoverage;
  if (weather.targetBattery) return state.battery >= weather.targetBattery;
  if (weather.targetHealth) return state.health >= weather.targetHealth;
  if (weather.targetChargeGain) return batteryGain >= weather.targetChargeGain;
  if (weather.targetReliability) return state.reliability >= weather.targetReliability;
  if (weather.targetSatisfaction) return state.satisfaction >= weather.targetSatisfaction;
  return false;
}

function playAction(actionKey) {
  if (state.finished) return;

  const action = actions[actionKey];
  if (!action || state.budget < action.cost) return;

  const weather = todayWeather();
  const previousBattery = state.battery;
  state.demandCut = 0;
  state.budget -= action.cost;
  const actionNote = action.apply(state);

  const healthFactor = clamp(state.health / 100, 0.62, 1.05);
  const reliabilityFactor = clamp(state.reliability / 100, 0.68, 1.04);
  const baseGeneration = 520 + state.panelLevel * 95;
  const generation = baseGeneration * weather.factor * healthFactor * reliabilityFactor;
  const demand = Math.max(420, weather.demand - state.demandCut);
  const batteryUse = Math.min(state.battery, Math.max(0, demand - generation) * 0.12);
  const covered = generation + batteryUse * 2.8;
  const coverage = clamp(covered / demand, 0, 1.15);
  const streakBonus = 1 + Math.min(state.goalStreak, 3) * 0.08;
  const savings = covered * 3.1 * streakBonus;
  const carbon = generation * 0.495;

  state.battery = clamp(Math.round(state.battery + Math.max(0, generation - demand) * 0.035 - batteryUse), 0, 100);
  const batteryGain = state.battery - previousBattery;
  const weatherWear = weather.className === "rainy" ? 4 : weather.name === "晴熱" ? 5 : 2;
  state.health = clamp(Math.round(state.health - weatherWear - (weather.healthPenalty ?? 0)), 0, 100);
  state.reliability = clamp(Math.round(state.reliability + (coverage >= 0.9 ? 2 : -5)), 0, 100);
  state.satisfaction = clamp(Math.round(state.satisfaction + (coverage >= 0.92 ? 3 : coverage >= 0.75 ? 0 : -7)), 0, 100);

  const metGoal = isGoalMet(weather, coverage, batteryGain);
  if (metGoal) {
    state.goalStreak += 1;
    state.missionBadges += 1;
    state.reputation = clamp(state.reputation + 5 + state.goalStreak, 0, 100);
    state.budget = clamp(state.budget + 6, 0, 120);
  } else {
    state.goalStreak = 0;
    state.reputation = clamp(state.reputation - 3, 0, 100);
  }

  state.totalGeneration += generation;
  state.totalSavings += savings;
  state.totalCarbon += carbon;

  const coverageText = Math.round(coverage * 100);
  setText("report-title", `${weather.event} | ${action.title}`);
    setText("report-text", `${actionNote} 今日發電 ${Math.round(generation)} kWh，供電率 ${coverageText}%。${metGoal ? "任務達成，獲得徽章與 🪙6 枚獎勵。" : "任務未達成，明天需要調整策略。"}`);
  setText("nanami-tip", metGoal ? `小南：太棒了！今天供電率 ${coverageText}%，校園很穩。` : `小南：今天供電率 ${coverageText}%，明天要優先處理最弱的資源。`);

  if (state.day >= 7) {
    finishGame();
  } else {
    state.day += 1;
  }

  updateUi();
  actionFeedback(actionKey);
}

function finishGame() {
  state.finished = true;
  const score = Math.round(
    state.totalGeneration / 90 +
    state.satisfaction * 1.1 +
    state.health * 0.8 +
    state.reliability +
    state.reputation * 0.7 +
    state.budget * 0.5 +
    state.missionBadges * 12
  );
  const rank = score >= 360 ? "S 永續校園總指揮" : score >= 300 ? "A 能源調度高手" : score >= 240 ? "B 穩定營運小隊" : "C 還能再優化";

  setText("report-title", `7 日挑戰完成：${rank}`);
  setText("report-text", `總分 ${score}。你累積發電 ${Math.round(state.totalGeneration)} kWh、減碳 ${Math.round(state.totalCarbon)} kg CO2，節省約 ${formatCoins(twdToCoins(state.totalSavings), 1)}，獲得 ${state.missionBadges} 枚任務徽章。`);
  setText("nanami-tip", `小南：本週結束！你拿到 ${state.missionBadges} 枚徽章，下週還能挑戰更穩的策略。`);
}

function resetGame() {
  state = { ...initialState };
  setText("report-title", "準備開始");
  setText("report-text", "選擇今天的策略，觀察發電、需求、儲能與校園反應。連續達成每日任務會累積加成。");
  updateUi();
}

document.querySelectorAll(".action-card").forEach((button) => {
  button.addEventListener("click", () => playAction(button.dataset.action));
});

$("reset-game").addEventListener("click", resetGame);

updateUi();
