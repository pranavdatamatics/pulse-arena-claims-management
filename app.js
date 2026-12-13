// Pulse Insurance & Arena Belgium Claims Adjudication Engine
document.addEventListener('DOMContentLoaded', () => {
  // In-memory application state
  const state = {
    activeScreen: 'screen-operational-dashboard',
    activeRole: 'marc',
    isFinancialHold: false,
    triageFilter: 'all',
    triageItems: [
      {
        id: 'DOC-2024-001',
        claimant: 'Lucas Moreau',
        dob: '12/04/2002',
        club: 'RFC Liège (ACFF)',
        injury: 'Knee Meniscus Tear',
        accidentDate: '14/10/2024',
        iban: 'BE68539007547034',
        confidence: 0.94,
        status: 'high-confidence',
        tamperDetected: false,
        channel: 'PDF Portal'
      },
      {
        id: 'DOC-2024-002',
        claimant: 'Emma Vandevelde',
        dob: '05/09/2000',
        club: 'KAA Gent Ladies (VVCS)',
        injury: 'Ankle Sprain Grade II',
        accidentDate: '16/10/2024',
        iban: 'BE44001299887766',
        confidence: 0.58,
        status: 'needs-verification',
        tamperDetected: false,
        channel: 'Scanned Post (Handwritten)'
      },
      {
        id: 'DOC-2024-003',
        claimant: 'Kamil Nowak',
        dob: '30/11/1995',
        club: 'Standard Liège Futsal',
        injury: 'Wrist Fracture',
        accidentDate: '10/10/2024',
        iban: 'BE12345678901234',
        confidence: 0.42,
        status: 'tampered',
        tamperDetected: true,
        channel: 'Shared Mailbox'
      }
    ],
    selectedTriageId: 'DOC-2024-001',
    // INAMI Adjudication Line Items
    medicalLines: [
      {
        id: 1,
        date: '15/10/2024',
        desc: 'Consultation Médecin Généraliste',
        inamiCode: '101010',
        charged: 45.00,
        mutuality: 26.00,
        tariff: 32.00,
        covered: 6.00,
        reasonCode: 'RC-15: Supplement Exceeds Permitted 50% Tariff Limit',
        overridden: false
      },
      {
        id: 2,
        date: '18/10/2024',
        desc: 'IRM Articulation Genou (Radiology)',
        inamiCode: '459416',
        charged: 210.00,
        mutuality: 175.00,
        tariff: 195.00,
        covered: 20.00,
        reasonCode: 'RC-00: Covered within INAMI scale',
        overridden: false
      },
      {
        id: 3,
        date: '22/10/2024',
        desc: 'Physiotherapy Rehabilitation (Session 1-3)',
        inamiCode: '560114',
        charged: 90.00,
        mutuality: 71.50,
        tariff: 71.50,
        covered: 0.00,
        reasonCode: 'RC-16: Physiotherapy supplements excluded (Easyclub BR-16)',
        overridden: false
      }
    ],
    deductibleApplied: 25.00,
    // Payment Batch Items
    paymentBatch: [
      {
        claimRef: 'CLM-2024-1044',
        claimant: 'Lucas Moreau',
        federation: 'ACFF / RFC Liège',
        iban: 'BE68 5390 0754 7034',
        status: 'Verified',
        badgeClass: 'badge-green',
        amount: 740.00,
        dualSignoff: 'Auto-prepared (Handler)'
      },
      {
        claimRef: 'CLM-2024-2099',
        claimant: 'Vincent Kompany',
        federation: 'VVCS / RSC Anderlecht',
        iban: 'BE89 0098 7654 3210',
        status: 'IBAN Change Pending Dual-Verification',
        badgeClass: 'badge-amber',
        amount: 1420.00,
        dualSignoff: 'Blocked by Rule BR-30'
      },
      {
        claimRef: 'CLM-2024-3011',
        claimant: 'Eden Hazard',
        federation: 'ACFF / AFC Tubize',
        iban: 'BE42 1122 3344 5566',
        status: 'Verified',
        badgeClass: 'badge-green',
        amount: 580.00,
        dualSignoff: 'Auto-prepared (Handler)'
      },
      {
        claimRef: 'CLM-2024-4022',
        claimant: 'Marc Degryse',
        federation: 'VVCS / Club Brugge',
        iban: 'BE77 9988 7766 5544',
        status: 'Manager Approved',
        badgeClass: 'badge-blue',
        amount: 2150.00,
        dualSignoff: 'Approved by Claire Controller'
      }
    ]
  };

  // UI Element Selectors
  const navTabs = document.querySelectorAll('.nav-tab');
  const screenViews = document.querySelectorAll('.screen-view');
  const personaSwitcher = document.getElementById('persona-switcher');
  const toastContainer = document.getElementById('toast-container');

  // Toast Feedback Helper
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    const bg = type === 'success' ? 'bg-slate-900 text-white' : type === 'error' ? 'bg-red-600 text-white' : 'bg-amber-600 text-white';
    toast.className = `${bg} px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2 text-xs sm:text-sm font-semibold pointer-events-auto transform transition-all duration-300 translate-y-2 opacity-0`;
    toast.innerHTML = `<span>${message}</span>`;
    toastContainer.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });
    setTimeout(() => {
      toast.classList.add('opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Screen Switching Logic
  function switchScreen(targetScreenId) {
    navTabs.forEach(tab => {
      const isActive = tab.getAttribute('data-target') === targetScreenId;
      tab.classList.toggle('active-tab', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    screenViews.forEach(screen => {
      screen.classList.toggle('hidden', screen.id !== targetScreenId);
    });
    state.activeScreen = targetScreenId;
  }

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchScreen(tab.getAttribute('data-target'));
    });
  });

  // Jump from dossier to adjudication screen
  const btnJumpAdjudicate = document.getElementById('btn-jump-adjudicate');
  if (btnJumpAdjudicate) {
    btnJumpAdjudicate.addEventListener('click', () => switchScreen('screen-calculation-adjudication'));
  }

  // ---------------------------------------------------------
  // SCREEN 1: Operations Dashboard & Triage Interactions
  // ---------------------------------------------------------
  const triageTableBody = document.getElementById('triage-table-body');
  const filterPills = document.querySelectorAll('.pill-filter');
  const triageSearchInput = document.getElementById('triage-search-input');
  const btnConfirmRegistration = document.getElementById('btn-confirm-registration');
  const btnVerifyIbanField = document.getElementById('btn-verify-iban-field');
  const ocrInputIban = document.getElementById('ocr-input-iban');
  const ibanConfidenceTag = document.getElementById('iban-confidence-tag');
  const ibanValidationMsg = document.getElementById('iban-validation-msg');

  function renderTriageQueue() {
    const filtered = state.triageItems.filter(item => {
      const matchFilter = state.triageFilter === 'all' || item.status === state.triageFilter;
      const q = (triageSearchInput.value || '').toLowerCase();
      const matchQuery = item.claimant.toLowerCase().includes(q) || item.club.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });

    triageTableBody.innerHTML = '';
    if (filtered.length === 0) {
      triageTableBody.innerHTML = '<div class="p-6 text-center text-xs text-slate-500">No incoming documents match filter criteria.</div>';
      return;
    }

    filtered.forEach(item => {
      const isSelected = item.id === state.selectedTriageId;
      const row = document.createElement('div');
      row.className = `p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 cursor-pointer transition-colors ${isSelected ? 'bg-blue-50/60 border-l-4 border-blue-600' : ''}`;
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', `Select ${item.id} for inspection`);

      let badge = '<span class="badge-green">High Confidence 94%</span>';
      if (item.status === 'needs-verification') {
        badge = '<span class="badge-amber">Verification Required (58%)</span>';
      } else if (item.status === 'tampered') {
        badge = '<span class="badge-red">Tamper Detected</span>';
      }

      row.innerHTML = `
        <div class="flex items-start space-x-3">
          <div class="w-8 h-8 rounded bg-slate-200 text-slate-700 font-mono text-xs flex items-center justify-center shrink-0 font-bold">
            PDF
          </div>
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-mono font-bold text-xs text-blue-900">${item.id}</span>
              <span class="text-xs text-slate-400">&bull;</span>
              <span class="text-xs font-semibold text-slate-800">${item.claimant}</span>
            </div>
            <p class="text-xs text-slate-500">${item.club} &bull; ${item.injury}</p>
          </div>
        </div>
        <div class="flex items-center space-x-2 justify-between sm:justify-end">
          ${badge}
          <button class="btn-claim text-[11px] font-semibold text-slate-600 hover:text-blue-700 px-2 py-1 bg-white border border-slate-200 rounded shadow-xs">
            Inspect
          </button>
        </div>
      `;

      row.addEventListener('click', () => {
        state.selectedTriageId = item.id;
        loadInspectorItem(item);
        renderTriageQueue();
      });

      triageTableBody.appendChild(row);
    });

    document.getElementById('triage-queue-count').textContent = `Showing ${filtered.length} items`;
  }

  function loadInspectorItem(item) {
    document.getElementById('inspector-doc-id').textContent = item.id;
    document.getElementById('ocr-input-name').value = item.claimant;
    document.getElementById('ocr-input-dob').value = item.dob;
    document.getElementById('ocr-input-club').value = item.club;
    document.getElementById('ocr-input-injury').value = item.injury;
    document.getElementById('ocr-input-date').value = item.accidentDate;
    ocrInputIban.value = item.iban;

    const tamperBox = document.getElementById('tamper-warning-box');
    const confidencePill = document.getElementById('inspector-confidence-pill');

    if (item.status === 'tampered') {
      tamperBox.classList.remove('hidden');
      confidencePill.className = 'badge-red';
      confidencePill.textContent = 'Suspected Tampering / Font Mismatch';
      btnConfirmRegistration.disabled = true;
      btnConfirmRegistration.classList.add('opacity-50', 'cursor-not-allowed');
    } else if (item.status === 'needs-verification') {
      tamperBox.classList.add('hidden');
      confidencePill.className = 'badge-amber';
      confidencePill.textContent = 'Verification Required';
      ibanConfidenceTag.className = 'text-[11px] font-bold text-amber-700';
      ibanConfidenceTag.textContent = 'Confidence: 58% (Threshold 80%)';
      ibanValidationMsg.innerHTML = '<span class="text-amber-700 font-semibold">Please review ambiguous digits against document</span>';
      btnConfirmRegistration.disabled = true;
      btnConfirmRegistration.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
      tamperBox.classList.add('hidden');
      confidencePill.className = 'badge-green';
      confidencePill.textContent = 'High Confidence 94%';
      ibanConfidenceTag.className = 'text-[11px] font-bold text-emerald-600';
      ibanConfidenceTag.textContent = 'Confidence: 94%';
      ibanValidationMsg.innerHTML = '<span class="text-emerald-700">Belgian format validated (Belfius Bank Brussels)</span>';
      btnConfirmRegistration.disabled = false;
      btnConfirmRegistration.classList.remove('opacity-50', 'cursor-not-allowed');
    }
  }

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.triageFilter = pill.getAttribute('data-filter');
      renderTriageQueue();
    });
  });

  if (triageSearchInput) {
    triageSearchInput.addEventListener('input', () => renderTriageQueue());
  }

  // Manual IBAN Verification Interaction (SC-02 in Gherkin)
  if (btnVerifyIbanField) {
    btnVerifyIbanField.addEventListener('click', () => {
      const val = ocrInputIban.value.trim().replace(/\s+/g, '');
      if (val.length >= 14 && val.startsWith('BE')) {
        ibanConfidenceTag.className = 'text-[11px] font-bold text-emerald-600';
        ibanConfidenceTag.textContent = 'Manually Verified';
        ibanValidationMsg.innerHTML = '<span class="text-emerald-700 font-semibold">&check; IBAN manually verified by intake operator</span>';
        btnConfirmRegistration.disabled = false;
        btnConfirmRegistration.classList.remove('opacity-50', 'cursor-not-allowed');
        // Update item in state
        const item = state.triageItems.find(i => i.id === state.selectedTriageId);
        if (item) {
          item.status = 'high-confidence';
          item.iban = val;
        }
        renderTriageQueue();
        showToast('IBAN verified. Confirm Registration action unlocked!');
      } else {
        ibanValidationMsg.innerHTML = '<span class="text-red-600 font-semibold">Invalid Belgian IBAN structure. Expected BE followed by 14 digits.</span>';
      }
    });
  }

  // Registration Confirmation (SC-01 in Gherkin)
  if (btnConfirmRegistration) {
    btnConfirmRegistration.addEventListener('click', () => {
      showToast('Claim CLM-2024-1044 registered in Insusoft with initial reserve €1,200.00');
      switchScreen('screen-claim-dossier');
    });
  }

  // Flag Tampering into Manager Drawer (SC-03 in Gherkin)
  const btnFlagFraud = document.getElementById('btn-flag-fraud');
  if (btnFlagFraud) {
    btnFlagFraud.addEventListener('click', () => {
      showToast('Document flagged for tampering & placed in Manager escalation drawer', 'warning');
      openManagerDrawer();
    });
  }

  // Quick post simulation
  const btnQuickNewDoc = document.getElementById('btn-quick-new-declaration');
  if (btnQuickNewDoc) {
    btnQuickNewDoc.addEventListener('click', () => {
      const newDocId = `DOC-2024-00${state.triageItems.length + 1}`;
      state.triageItems.unshift({
        id: newDocId,
        claimant: 'Thibaut Courtois',
        dob: '11/05/1992',
        club: 'KRC Genk Youth',
        injury: 'Ankle Tendonitis',
        accidentDate: '19/10/2024',
        iban: 'BE99223344556677',
        confidence: 0.91,
        status: 'high-confidence',
        tamperDetected: false,
        channel: 'Federation Web Ingest'
      });
      state.selectedTriageId = newDocId;
      renderTriageQueue();
      loadInspectorItem(state.triageItems[0]);
      showToast(`New intake submission ${newDocId} ingested via PDF parser.`);
    });
  }

  // Keyboard Shortcut [C] to inspect first unverified item
  document.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C') {
      if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        const unverified = state.triageItems.find(i => i.status === 'needs-verification');
        if (unverified) {
          state.selectedTriageId = unverified.id;
          loadInspectorItem(unverified);
          renderTriageQueue();
          showToast(`Inspecting low-confidence item ${unverified.id}`);
        }
      }
    }
  });

  // ---------------------------------------------------------
  // SCREEN 2: Claim Dossier 360 Interactions (FR-02, FR-06)
  // ---------------------------------------------------------
  const btnToggleFinancialHold = document.getElementById('btn-toggle-financial-hold');
  const dossierHoldBanner = document.getElementById('dossier-hold-banner');
  const dossierStatusPill = document.getElementById('dossier-status-pill');
  const btnReleaseHoldInline = document.getElementById('btn-release-hold-inline');
  const btnTriggerRelapseModal = document.getElementById('btn-trigger-relapse-modal');
  const relapseModal = document.getElementById('relapse-modal');
  const btnRelapseNew = document.getElementById('btn-relapse-new');
  const btnRelapseReopen = document.getElementById('btn-relapse-reopen');
  const btnTriggerChaseModal = document.getElementById('btn-trigger-chase-modal');

  function setFinancialHold(holdActive) {
    state.isFinancialHold = holdActive;
    if (holdActive) {
      dossierHoldBanner.classList.remove('hidden');
      dossierHoldBanner.classList.add('flex');
      dossierStatusPill.className = 'badge-red';
      dossierStatusPill.textContent = 'Financial Hold: Unpaid Club Premium';
      showToast('Claim registered with Financial Hold (BR-05: Premium Unpaid)', 'warning');
    } else {
      dossierHoldBanner.classList.add('hidden');
      dossierHoldBanner.classList.remove('flex');
      dossierStatusPill.className = 'badge-green';
      dossierStatusPill.textContent = 'Active / In Adjudication';
      showToast('Financial hold released. Settlements unlocked.');
    }
  }

  if (btnToggleFinancialHold) {
    btnToggleFinancialHold.addEventListener('click', () => setFinancialHold(!state.isFinancialHold));
  }
  if (btnReleaseHoldInline) {
    btnReleaseHoldInline.addEventListener('click', () => setFinancialHold(false));
  }

  // Relapse Modal Interaction (SC in FR-02)
  if (btnTriggerRelapseModal) {
    btnTriggerRelapseModal.addEventListener('click', () => relapseModal.classList.remove('hidden'));
  }
  if (btnRelapseNew) {
    btnRelapseNew.addEventListener('click', () => {
      relapseModal.classList.add('hidden');
      showToast('Created new unique claim record CLM-2024-9901 for Jean Dupont.');
    });
  }
  if (btnRelapseReopen) {
    btnRelapseReopen.addEventListener('click', () => {
      relapseModal.classList.add('hidden');
      showToast('Reopened historical claim CLM-BE-2023-889. Prior reserve reactivated.');
    });
  }

  // Dynamic Context-Aware Chase Dispatch (FR-06)
  if (btnTriggerChaseModal) {
    btnTriggerChaseModal.addEventListener('click', () => {
      const timeline = document.getElementById('dossier-timeline-stream');
      const eventDiv = document.createElement('div');
      eventDiv.className = 'relative flex items-start space-x-3 text-sm pl-8';
      eventDiv.innerHTML = `
        <div class="absolute left-1.5 top-1.5 w-4 h-4 rounded-full bg-teal-500 border-2 border-white shadow-sm"></div>
        <div class="bg-teal-50/60 p-3 rounded-lg border border-teal-200 w-full">
          <div class="flex items-center justify-between">
            <span class="font-bold text-teal-900 text-xs">Context-Aware Recovery Questionnaire: REPRISE_TRAVAIL_FR</span>
            <span class="text-[11px] text-slate-500">Just Now</span>
          </div>
          <p class="text-xs text-slate-700 mt-1">Dispatched return-to-work questionnaire for employed victim. 28-day timer reset.</p>
          <div class="mt-1 text-[10px] text-slate-500">
            Disclosure: &ldquo;Automated notification generated by Pulse Insurance Claims Engine&rdquo; | State: <strong class="text-emerald-700">Delivered</strong>
          </div>
        </div>
      `;
      timeline.prepend(eventDiv);
      showToast('Bilingual recovery questionnaire dispatched with EU AI Act disclosure line.');
    });
  }

  // High reserve simulation trigger
  const btnSimulateHighReserve = document.getElementById('btn-simulate-high-reserve');
  if (btnSimulateHighReserve) {
    btnSimulateHighReserve.addEventListener('click', () => {
      openManagerDrawer();
      showToast('Reserve expansion exceeds €7,000 baseline — Manager approval mandated.', 'warning');
    });
  }

  // ---------------------------------------------------------
  // SCREEN 3: INAMI Adjudication Matrix (FR-03, FR-05)
  // ---------------------------------------------------------
  const inamiTableBody = document.getElementById('inami-table-body');
  const dockGross = document.getElementById('dock-gross');
  const dockMutuality = document.getElementById('dock-mutuality');
  const dockFranchise = document.getElementById('dock-franchise');
  const dockNetTotal = document.getElementById('dock-net-total');
  const btnRecalculateDecompte = document.getElementById('btn-recalculate-decompte');
  const btnApproveSettlement = document.getElementById('btn-approve-settlement');
  const overrideModal = document.getElementById('override-modal');
  const btnCloseOverride = document.getElementById('btn-close-override');
  const btnCancelOverride = document.getElementById('btn-cancel-override');
  const overrideForm = document.getElementById('override-form');
  let activeOverrideLineId = null;

  function renderInamiMatrix() {
    inamiTableBody.innerHTML = '';
    let sumCharged = 0;
    let sumMutuality = 0;
    let sumCovered = 0;

    state.medicalLines.forEach(line => {
      sumCharged += line.charged;
      sumMutuality += line.mutuality;
      sumCovered += line.covered;

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50/80 transition-colors';
      tr.innerHTML = `
        <td class="px-4 py-3">
          <strong class="text-slate-900 block text-xs">${line.desc}</strong>
          <span class="text-[11px] text-slate-500">${line.date}</span>
        </td>
        <td class="px-4 py-3 font-mono text-xs font-semibold text-slate-700">${line.inamiCode}</td>
        <td class="px-4 py-3 text-right font-mono text-xs">€${line.charged.toFixed(2)}</td>
        <td class="px-4 py-3 text-right font-mono text-xs text-blue-700">€${line.mutuality.toFixed(2)}</td>
        <td class="px-4 py-3 text-right font-mono text-xs text-slate-500">€${line.tariff.toFixed(2)}</td>
        <td class="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900">
          ${line.overridden ? `<span class="badge-amber mr-1">Overridden</span>` : ''}
          €${line.covered.toFixed(2)}
        </td>
        <td class="px-4 py-3 text-xs text-slate-600 max-w-xs">
          <span class="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">${line.reasonCode}</span>
        </td>
        <td class="px-4 py-3 text-center">
          <button class="btn-override-line text-xs font-semibold text-blue-600 hover:text-blue-900 px-2 py-1 rounded hover:bg-blue-50" data-id="${line.id}">
            Override
          </button>
        </td>
      `;
      inamiTableBody.appendChild(tr);
    });

    // Attach event listeners to override buttons
    document.querySelectorAll('.btn-override-line').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.getAttribute('data-id'), 10);
        openOverrideModal(id);
      });
    });

    const netPayable = Math.max(0, sumCovered - state.deductibleApplied);
    dockGross.textContent = `€${sumCharged.toFixed(2)}`;
    dockMutuality.textContent = `-€${sumMutuality.toFixed(2)}`;
    dockFranchise.textContent = `-€${state.deductibleApplied.toFixed(2)}`;
    dockNetTotal.textContent = `€${(sumCovered > 0 ? (sumCovered).toFixed(2) : '0.00')}`;
  }

  function openOverrideModal(lineId) {
    activeOverrideLineId = lineId;
    const line = state.medicalLines.find(l => l.id === lineId);
    if (line) {
      document.getElementById('override-item-name').textContent = line.desc;
      document.getElementById('override-input-amount').value = line.covered > 0 ? line.covered : '18.50';
      overrideModal.classList.remove('hidden');
    }
  }

  function closeOverrideModal() {
    overrideModal.classList.add('hidden');
    activeOverrideLineId = null;
  }

  if (btnCloseOverride) btnCloseOverride.addEventListener('click', closeOverrideModal);
  if (btnCancelOverride) btnCancelOverride.addEventListener('click', closeOverrideModal);

  if (overrideForm) {
    overrideForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const amt = parseFloat(document.getElementById('override-input-amount').value);
      const reasonCode = document.getElementById('override-reason-code').value;
      const notes = document.getElementById('override-justification').value.trim();
      const errorMsg = document.getElementById('override-error-msg');

      if (!reasonCode || !notes) {
        errorMsg.classList.remove('hidden');
        return;
      }
      errorMsg.classList.add('hidden');

      const line = state.medicalLines.find(l => l.id === activeOverrideLineId);
      if (line) {
        line.covered = amt;
        line.reasonCode = `${reasonCode}: ${notes}`;
        line.overridden = true;
      }
      closeOverrideModal();
      renderInamiMatrix();
      showToast(`Line ${line.desc} overridden to €${amt.toFixed(2)} and logged to audit.`);
    });
  }

  if (btnRecalculateDecompte) {
    btnRecalculateDecompte.addEventListener('click', () => {
      // SC in FR-03: subsequent calculations apply €0 franchise with RC-01
      state.deductibleApplied = 0;
      document.getElementById('franchise-status-tag').textContent = 'Exhausted (RC-01)';
      document.getElementById('franchise-status-tag').className = 'text-emerald-400 font-bold';
      showToast('Décompte recalculated: Policy excess exhausted (RC-01: Deductible Already Exhausted)');
      renderInamiMatrix();
    });
  }

  // Settlement Approval Interaction with >€1,500 Rule Check
  if (btnApproveSettlement) {
    btnApproveSettlement.addEventListener('click', () => {
      if (state.isFinancialHold) {
        showToast('Payment locked by Financial Hold (BR-05 Unpaid Federation Premium)', 'error');
        return;
      }
      const currentTotal = 740.00; // Under €1,500
      showToast(`Settlement of €${currentTotal.toFixed(2)} approved! Quittance queued for Isabel batch.`);
      switchScreen('screen-payment-batch-verification');
    });
  }

  // ---------------------------------------------------------
  // SCREEN 4: Payment Pre-Check & Isabel Interactions (FR-04)
  // ---------------------------------------------------------
  const batchTableBody = document.getElementById('batch-table-body');
  const btnExportIsabel = document.getElementById('btn-export-isabel');
  const btnSimulateSplitPayout = document.getElementById('btn-simulate-split-payout');
  const ribModal = document.getElementById('rib-modal');
  const btnReviewIbanProof = document.getElementById('btn-review-iban-proof');
  const btnCloseRib = document.getElementById('btn-close-rib');
  const btnRejectRib = document.getElementById('btn-reject-rib');
  const btnApproveRib = document.getElementById('btn-approve-rib');
  const batchAlertBanner = document.getElementById('batch-alert-banner');

  function renderPaymentBatch() {
    batchTableBody.innerHTML = '';
    let sum = 0;
    let hasPendingMakerChecker = false;

    state.paymentBatch.forEach(item => {
      sum += item.amount;
      if (item.status.includes('Pending')) hasPendingMakerChecker = true;

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50/80 transition-colors';
      tr.innerHTML = `
        <td class="px-4 py-3">
          <strong class="font-mono text-xs text-slate-900 block">${item.claimRef}</strong>
          <span class="text-xs text-slate-600">${item.claimant}</span>
        </td>
        <td class="px-4 py-3 text-xs text-slate-600">${item.federation}</td>
        <td class="px-4 py-3 font-mono text-xs font-semibold text-slate-800">${item.iban}</td>
        <td class="px-4 py-3"><span class="${item.badgeClass}">${item.status}</span></td>
        <td class="px-4 py-3 text-right font-mono text-sm font-bold text-slate-900">€${item.amount.toFixed(2)}</td>
        <td class="px-4 py-3 text-center text-xs text-slate-500">
          ${item.status.includes('Pending') ? `<button class="btn-open-rib text-xs font-bold text-amber-700 underline">Verify Proof</button>` : item.dualSignoff}
        </td>
      `;
      batchTableBody.appendChild(tr);
    });

    document.getElementById('batch-grand-total').textContent = `€${sum.toFixed(2)}`;

    // Isabel Export guard
    if (btnExportIsabel) {
      if (hasPendingMakerChecker) {
        btnExportIsabel.disabled = true;
        btnExportIsabel.classList.add('opacity-50', 'cursor-not-allowed');
      } else {
        btnExportIsabel.disabled = false;
        btnExportIsabel.classList.remove('opacity-50', 'cursor-not-allowed');
      }
    }

    document.querySelectorAll('.btn-open-rib').forEach(b => {
      b.addEventListener('click', () => ribModal.classList.remove('hidden'));
    });
  }

  if (btnReviewIbanProof) {
    btnReviewIbanProof.addEventListener('click', () => ribModal.classList.remove('hidden'));
  }
  if (btnCloseRib) btnCloseRib.addEventListener('click', () => ribModal.classList.add('hidden'));
  if (btnRejectRib) {
    btnRejectRib.addEventListener('click', () => {
      ribModal.classList.add('hidden');
      showToast('IBAN change rejected. Reverted to declaration account.', 'warning');
    });
  }

  // Maker-Checker Authorization (FR-04)
  if (btnApproveRib) {
    btnApproveRib.addEventListener('click', () => {
      const item = state.paymentBatch.find(i => i.claimRef === 'CLM-2024-2099');
      if (item) {
        item.status = 'Verified';
        item.badgeClass = 'badge-green';
        item.dualSignoff = 'Signed by Simon Ledger (Accountant)';
      }
      ribModal.classList.add('hidden');
      batchAlertBanner.classList.add('hidden');
      renderPaymentBatch();
      showToast('Maker-Checker Signoff Complete! Isabel export unlocked.');
    });
  }

  // Single-Account Payout Violation Guard (BR-07 in Gherkin)
  if (btnSimulateSplitPayout) {
    btnSimulateSplitPayout.addEventListener('click', () => {
      showToast('Single-account payout rule violated: Payments must be disbursed to exactly one verified IBAN (BR-07)', 'error');
    });
  }

  if (btnExportIsabel) {
    btnExportIsabel.addEventListener('click', () => {
      showToast('SEPA XML batch generated and dispatched to Isabel 6 gateway!');
    });
  }

  // ---------------------------------------------------------
  // CONTEXTUAL DRAWER: Manager Escalation (>€1,500 / >€7,000)
  // ---------------------------------------------------------
  const managerDrawer = document.getElementById('manager-drawer');
  const btnOpenDrawer = document.getElementById('btn-manager-drawer');
  const btnCloseDrawer = document.getElementById('btn-close-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const btnAuthorizeEscalation = document.getElementById('btn-authorize-escalation');
  const btnApproveReserveEscalation = document.getElementById('btn-approve-reserve-escalation');

  function openManagerDrawer() {
    managerDrawer.classList.remove('hidden');
  }
  function closeManagerDrawer() {
    managerDrawer.classList.add('hidden');
  }

  if (btnOpenDrawer) btnOpenDrawer.addEventListener('click', openManagerDrawer);
  if (btnCloseDrawer) btnCloseDrawer.addEventListener('click', closeManagerDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeManagerDrawer);

  if (btnAuthorizeEscalation) {
    btnAuthorizeEscalation.addEventListener('click', () => {
      const comment = document.getElementById('manager-audit-comment').value;
      document.getElementById('escalation-card-payment').innerHTML = `
        <div class="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-900">
          <strong>Manager Approval Stamped:</strong> Settlement €2,150.00 authorized by Claire Controller (SR-04).<br>
          <span class="font-mono text-[11px]">Timestamp: ${new Date().toLocaleTimeString()} CET &bull; Note: ${comment}</span>
        </div>
      `;
      document.getElementById('alert-counter-badge').textContent = '1';
      showToast('Settlement of €2,150.00 stamped with Manager Approval (SR-04)');
    });
  }

  if (btnApproveReserveEscalation) {
    btnApproveReserveEscalation.addEventListener('click', () => {
      document.getElementById('escalation-card-reserve').innerHTML = `
        <div class="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-900">
          <strong>Reserve Expansion Approved:</strong> High-exposure ceiling expanded to €8,500.00 for CLM-2024-8119.
        </div>
      `;
      document.getElementById('alert-counter-badge').textContent = '0';
      document.getElementById('alert-counter-badge').classList.add('hidden');
      showToast('Reserve expansion approved by Claire Controller.');
    });
  }

  // Persona Switcher Simulation Context
  if (personaSwitcher) {
    personaSwitcher.addEventListener('change', (e) => {
      state.activeRole = e.target.value;
      if (state.activeRole === 'alex') {
        switchScreen('screen-operational-dashboard');
        showToast('Switched to Alex Triage (SR-01) view');
      } else if (state.activeRole === 'claire') {
        openManagerDrawer();
        showToast('Switched to Claire Controller (SR-04) — Manager Queue opened');
      } else if (state.activeRole === 'simon') {
        switchScreen('screen-payment-batch-verification');
        showToast('Switched to Simon Ledger (SR-05) view');
      } else {
        switchScreen('screen-claim-dossier');
        showToast('Switched to Marc Adjudicator (SR-02/03) view');
      }
    });
  }

  // Initial Renders
  renderTriageQueue();
  loadInspectorItem(state.triageItems[0]);
  renderInamiMatrix();
  renderPaymentBatch();
});
