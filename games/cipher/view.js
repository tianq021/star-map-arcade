"use strict";

let selectedSlot = 0;

function selectSlot(index) {
  selectedSlot = index;
  renderCipher();
}

function recordPort(port, hinted = false) {
  const slot = selectedSlot;
  state.translation[slot] = port;
  state.moves++;
  message = "";
  if (hinted) {
    state.hints++;
    const rows = map.clues.flatMap((clue, i) => clue.slots.includes(slot) ? [i + 1] : []);
    message = map.marks[slot] + " 和「" + map.ports[port] + "」都只出现在记录 " + rows.join("、") + "。";
  }
  const empty = state.translation.indexOf(-1);
  if (empty !== -1) selectedSlot = empty;
  else if (!cipherSolved(map, state)) message += "航线还未吻合，可选中任一符号改译。";
}

function buildCipher() {
  const empty = state.translation.indexOf(-1);
  selectedSlot = Math.max(0, empty);
  const table = $("records");
  table.replaceChildren();
  map.clues.forEach((clue, i) => {
    const row = table.insertRow();
    row.insertCell().textContent = String(i + 1).padStart(2, "0");
    const symbols = row.insertCell();
    for (const slot of clue.slots) {
      const mark = document.createElement("span");
      mark.dataset.slot = slot;
      mark.textContent = map.marks[slot];
      symbols.append(mark);
    }
    row.insertCell().textContent = clue.ports.map(port => map.ports[port]).join("、");
  });
  $("itinerary").replaceChildren(...map.marks.map((symbol, index) => {
    const button = document.createElement("button");
    const mark = document.createElement("b");
    mark.textContent = symbol;
    button.append(mark, document.createElement("span"));
    button.onclick = () => selectSlot(index);
    return button;
  }));
  $("portList").replaceChildren(...map.ports.map((name, port) => {
    const button = document.createElement("button");
    button.className = "quiet";
    button.textContent = name;
    button.value = port;
    return button;
  }));
}

function renderCipher() {
  const filled = state.translation.filter(port => port !== -1).length;
  $("count").textContent = filled + " / " + map.marks.length;
  for (const [i, button] of Array.from($("itinerary").children).entries()) {
    const name = map.ports[state.translation[i]] ?? "待译";
    button.lastChild.textContent = name;
    button.setAttribute("aria-label", "第 " + (i + 1) + " 站 " + map.marks[i] + "，" + name);
    button.setAttribute("aria-pressed", String(i === selectedSlot));
  }
  for (const mark of $("records").querySelectorAll("[data-slot]")) {
    mark.classList.toggle("tracked", Number(mark.dataset.slot) === selectedSlot);
  }
  $("portPrompt").textContent = "为 " + map.marks[selectedSlot] + " 选择星港";
  for (const [i, button] of Array.from($("portList").children).entries()) {
    button.disabled = won || state.translation[selectedSlot] === i;
  }
  $("moves").textContent = state.moves + " 次填写";
  $("hint").disabled = won;
  $("reset").disabled = state.moves === 0;
}

const roundGame = {
  generate: makeCipher,
  newState: map => ({translation: map.marks.map(() => -1), moves: 0, hints: 0}),
  solved: cipherSolved,
  guide: "每枚符号代表一座星港。每份监听记录里的符号和港名一一对应，但顺序已打乱。若两份记录只有一个共同符号，它就对应两份记录共有的港名。",
  controls: "点选航线中的符号，再选港名。监听记录会标出所选符号，已填的港名可以修改。提示会译出一站并列出对应记录。",
  success: "译文已确认，航线接通。",
  sectorLabel: sector => sector.n + " 座星港",
  scoring: spec => "每次填写计一步，每次提示另扣 10 奖励分。每张图首通获得 " + spec.n ** 2 + " 经验，重玩只累计提高的分数。",
  build: buildCipher,
  render: renderCipher,
  hint() {
    if (map.answer[selectedSlot] === state.translation[selectedSlot]) {
      selectedSlot = map.answer.findIndex((port, i) => port !== state.translation[i]);
    }
    recordPort(map.answer[selectedSlot], true);
  },
  bindControls() {
    $("portList").onclick = event => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      recordPort(Number(button.value));
      saveAndRender();
    };
  }
};
