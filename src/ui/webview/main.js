// Plain DOM rendering — no framework. The webview is purely a function of
// the latest ViewState pushed from Extension Core; it never holds its own
// business state beyond the transient "friction gate countdown" UI tick.

(function () {
  const vscode = acquireVsCodeApi();
  const root = document.getElementById('root');

  /** @type {any} */
  let state = null;
  let frictionGateSecondsLeft = 0;
  let frictionGateTimer = null;

  function send(event) {
    vscode.postMessage(event);
  }

  function formatMs(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function statusText(s) {
    switch (s.state) {
      case 'idle':
        return s.mode === 'interval' ? 'Ready — waiting for prompt' : 'Ready';
      case 'locked':
        return 'Locked';
      case 'interval_open':
        return 'AI access open — go prompt';
      case 'interval_cooldown':
        return `Next prompt available in ${formatMs(s.timeRemainingMs)}`;
      default:
        return '';
    }
  }

  function render() {
    if (!state) {
      root.textContent = 'Loading…';
      return;
    }

    const isActive = state.state !== 'idle';
    root.innerHTML = '';
    root.appendChild(renderModeSwitcher());
    root.appendChild(renderStatusLine());

    if (isActive) {
      root.appendChild(renderCountdown());
    } else {
      root.appendChild(renderTimerInput());
      root.appendChild(renderExtensionList());
    }

    root.appendChild(renderPrimaryAction());

    if (isActive) {
      root.appendChild(renderEarlyExit());
    }

    root.appendChild(renderStreak());

    if (!state.daemonAvailable) {
      const warn = document.createElement('div');
      warn.className = 'status-line';
      warn.textContent = 'Daemon unavailable — extensions only, firewall blocking disabled';
      root.appendChild(warn);
    }
  }

  function renderModeSwitcher() {
    const wrap = document.createElement('div');
    wrap.className = 'mode-switcher';
    for (const mode of ['lock', 'interval']) {
      const btn = document.createElement('button');
      btn.textContent = mode === 'lock' ? 'Lock Mode' : 'Interval Mode';
      btn.className = state.mode === mode ? 'active' : '';
      btn.disabled = state.state !== 'idle';
      btn.onclick = () => send({ type: 'mode:change', mode });
      wrap.appendChild(btn);
    }
    return wrap;
  }

  function renderStatusLine() {
    const el = document.createElement('div');
    el.className = `status-line ${state.state === 'idle' ? 'idle' : 'locked'}`;
    el.textContent = statusText(state);
    return el;
  }

  function renderCountdown() {
    const el = document.createElement('div');
    el.className = 'countdown';
    el.textContent = formatMs(state.timeRemainingMs);
    return el;
  }

  function renderTimerInput() {
    const wrap = document.createElement('div');
    const label = document.createElement('label');
    label.textContent =
      state.mode === 'lock' ? 'Lock duration (minutes): ' : 'Cooldown duration (minutes): ';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.value = String(state.durationMinutes);
    input.onchange = () => send({ type: 'timer:set', minutes: Number(input.value) });
    label.appendChild(input);
    wrap.appendChild(label);
    return wrap;
  }

  function renderExtensionList() {
    const wrap = document.createElement('div');
    wrap.className = 'extension-list';
    for (const ext of state.extensions) {
      const row = document.createElement('div');
      row.className = 'extension-row';

      const name = document.createElement('span');
      name.textContent = ext.name;

      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = ext.enabled;
      toggle.onchange = () =>
        send({ type: 'extension:toggle', id: ext.id, enabled: toggle.checked });

      row.appendChild(name);
      row.appendChild(toggle);
      wrap.appendChild(row);
    }
    return wrap;
  }

  function renderPrimaryAction() {
    const btn = document.createElement('button');
    btn.className = 'primary-action';

    if (state.mode === 'lock') {
      if (state.state === 'idle') {
        btn.textContent = 'Lock';
        btn.onclick = () => send({ type: 'lock:activate' });
      } else {
        btn.textContent = 'Locked';
        btn.disabled = true;
      }
    } else {
      if (state.state === 'idle') {
        btn.textContent = "I'm prompting now";
        btn.onclick = () => send({ type: 'interval:prompt-open' });
      } else if (state.state === 'interval_open') {
        btn.textContent = 'Start Cooldown';
        btn.onclick = () => send({ type: 'interval:cooldown-start' });
      } else {
        btn.textContent = 'Cooling down…';
        btn.disabled = true;
      }
    }

    return btn;
  }

  function renderEarlyExit() {
    const wrap = document.createElement('div');
    wrap.className = 'early-exit';

    if (frictionGateTimer) {
      const gate = document.createElement('div');
      gate.className = 'friction-gate';
      gate.textContent = `Confirm exit in ${frictionGateSecondsLeft}s…`;

      const confirmBtn = document.createElement('button');
      confirmBtn.textContent = 'Confirm exit';
      confirmBtn.disabled = frictionGateSecondsLeft > 0;
      confirmBtn.onclick = () => {
        clearFrictionGate();
        send({ type: 'lock:early-exit-confirm' });
      };

      const cancelBtn = document.createElement('button');
      cancelBtn.textContent = 'Stay locked';
      cancelBtn.onclick = () => {
        clearFrictionGate();
        send({ type: 'lock:early-exit-cancel' });
      };

      gate.appendChild(document.createElement('br'));
      gate.appendChild(confirmBtn);
      gate.appendChild(cancelBtn);
      wrap.appendChild(gate);
    } else {
      const link = document.createElement('button');
      link.textContent = 'Exit early';
      link.onclick = () => {
        send({ type: 'lock:early-exit-request' });
        startFrictionGate();
      };
      wrap.appendChild(link);
    }

    return wrap;
  }

  function renderStreak() {
    const el = document.createElement('div');
    el.className = 'streak';
    el.textContent = `Streak: ${state.stats.streak} · Completed: ${state.stats.completed} · Broken: ${state.stats.broken}`;
    return el;
  }

  function startFrictionGate() {
    frictionGateSecondsLeft = 10;
    frictionGateTimer = setInterval(() => {
      frictionGateSecondsLeft -= 1;
      if (frictionGateSecondsLeft <= 0) {
        frictionGateSecondsLeft = 0;
      }
      render();
    }, 1000);
    render();
  }

  function clearFrictionGate() {
    if (frictionGateTimer) {
      clearInterval(frictionGateTimer);
      frictionGateTimer = null;
    }
    frictionGateSecondsLeft = 0;
  }

  window.addEventListener('message', (event) => {
    const message = event.data;
    if (message.type === 'state:update') {
      state = message.state;
      render();
    }
  });

  render();
})();
