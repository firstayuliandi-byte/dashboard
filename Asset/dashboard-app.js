(function () {
  const core = window.DashboardCore;
  const spreadsheetId = '119-4syaXV4KzvyPfxDBN9bqBGUlrtOBoS-uCSiuDEnI';
  const SHEETS = {
    performance: { gid: '786782506', name: 'Input Rev SLA' },
    complaint: { gid: '1289826345', name: 'Input Complaint' },
    prodPicker: { gid: '1576995314', name: 'Input Prod Picker' },
    prodDriver: { gid: '367541177', name: 'Input Prod Driver' },
    staff: { gid: '0', name: 'Input Staff management' },
  };

  const state = {
    activeTab: 'performance',
    performanceRows: [],
    complaintRows: [],
    pickerRows: [],
    driverRows: [],
    staffRows: [],
    loadWarnings: [],
    charts: {
      performanceTrend: null,
      complaintTrend: null,
      complaintComparison: null,
    },
  };

  const SHEET_FETCH_TIMEOUT_MS = 25000;

  const tabTitles = {
    performance: 'Performance',
    complaint: 'Complaint',
    productivity: 'Productivity',
    raport: 'Raport Mitra',
    peta: 'Peta',
    upload: 'Upload File',
  };

  const filterFrom = document.getElementById('filterFrom');
  const filterTo = document.getElementById('filterTo');
  const filterHub = document.getElementById('filterHub');
  const targetComplaint = document.getElementById('targetComplaint');
  const targetInHub = document.getElementById('targetInHub');
  const targetOutHub = document.getElementById('targetOutHub');
  const pageTitle = document.getElementById('pageTitle');
  const scopeChip = document.getElementById('scopeChip');
  const targetChip = document.getElementById('targetChip');
  const navItems = [...document.querySelectorAll('[data-tab]')];
  const tabPanels = [...document.querySelectorAll('.tab-panel')];

  function getSheetUrls(sheet) {
    const baseUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`;
    const encodedName = encodeURIComponent(sheet.name);
    return [
      `${baseUrl}&sheet=${encodedName}`,
      `${baseUrl}&gid=${sheet.gid}&sheet=${encodedName}`,
      `${baseUrl}&gid=${sheet.gid}`,
    ];
  }

  async function fetchSheet(sheet) {
    let lastError = null;

    for (const url of getSheetUrls(sheet)) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), SHEET_FETCH_TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          cache: 'no-store',
          credentials: 'omit',
          mode: 'cors',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const text = await response.text();
        if (!String(text || '').trim()) {
          throw new Error('Response kosong');
        }

        window.clearTimeout(timeoutId);
        return text;
      } catch (error) {
        lastError = error;
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    const detail = lastError && lastError.name === 'AbortError'
      ? 'timeout'
      : (lastError && lastError.message) || 'unknown error';
    throw new Error(`Gagal mengambil sheet ${sheet.name} (${detail})`);
  }

  function getLocalServerHint() {
    return 'Dashboard dibuka langsung dari file. Jalankan lewat local server, misalnya: python -m http.server 8000 lalu buka http://localhost:8000/index.html';
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusBadge(status) {
    return `<span class="status-pill ${status === 'Target' ? 'ok' : 'bad'}">${escapeHtml(status)}</span>`;
  }

  function directionBadge(direction) {
    if (direction === 'up') return '<span class="status-pill bad">↑ Up</span>';
    if (direction === 'down') return '<span class="status-pill ok">↓ Down</span>';
    return '<span class="status-pill neutral-pill">→ Flat</span>';
  }

  function renderRows(target, markup, columnCount) {
    if (!target) return;
    target.innerHTML = markup || `<tr><td colspan="${columnCount}" class="empty">Tidak ada data pada periode aktif.</td></tr>`;
  }

  function getTargets() {
    return {
      complaintTarget: Number(targetComplaint.value || 0),
      inHubTarget: Number(targetInHub.value || 0),
      outHubTarget: Number(targetOutHub.value || 0),
    };
  }

  function getDateOptionsForTab(tabName) {
    const mapping = {
      performance: state.performanceRows,
      complaint: state.complaintRows,
      productivity: [...state.pickerRows, ...state.driverRows],
      raport: state.staffRows,
      peta: state.performanceRows,
      upload: state.performanceRows,
    };
    return core.uniqueValues((mapping[tabName] || []).map((row) => row.isoDate)).sort();
  }

  function fillDateSelects(dateOptions) {
    if (!dateOptions.length) {
      filterFrom.innerHTML = '<option value="">-</option>';
      filterTo.innerHTML = '<option value="">-</option>';
      return;
    }

    const optionsMarkup = dateOptions
      .map((isoDate) => `<option value="${isoDate}">${core.formatDateLabelFromIso(isoDate)}</option>`)
      .join('');

    filterFrom.innerHTML = optionsMarkup;
    filterTo.innerHTML = optionsMarkup;

    if (!dateOptions.includes(filterFrom.value)) filterFrom.value = dateOptions[0];
    if (!dateOptions.includes(filterTo.value)) filterTo.value = dateOptions[dateOptions.length - 1];
    if (filterFrom.value > filterTo.value) filterTo.value = filterFrom.value;
  }

  function fillHubSelect() {
    const hubs = core.buildHubOptions(state.performanceRows, state.complaintRows, state.pickerRows, state.driverRows, state.staffRows);
    filterHub.innerHTML = hubs
      .map((hub) => `<option value="${escapeHtml(hub)}">${escapeHtml(hub === 'all' ? 'Semua Hub' : hub)}</option>`)
      .join('');
    if (!hubs.includes(filterHub.value)) filterHub.value = 'all';
  }

  function getCurrentDateRange() {
    const dates = getDateOptionsForTab(state.activeTab);
    if (!dates.length) return { fromIso: '', toIso: '' };
    const fromIso = filterFrom.value || dates[0];
    const toIso = filterTo.value || dates[dates.length - 1];
    return { fromIso, toIso: fromIso > toIso ? fromIso : toIso };
  }

  function getCurrentHub() {
    return filterHub.value || 'all';
  }

  function updateHeader(range, targets) {
    const hubLabel = getCurrentHub() === 'all' ? 'Semua Hub' : getCurrentHub();
    scopeChip.textContent = range.fromIso && range.toIso
      ? `${tabTitles[state.activeTab]} • ${core.formatDateLabelFromIso(range.fromIso)} - ${core.formatDateLabelFromIso(range.toIso)} • ${hubLabel}`
      : `${tabTitles[state.activeTab]} • tidak ada data`;
    const baseTargetText = `Target complaint ${core.formatInteger(targets.complaintTarget)} | In Hub ${core.formatDecimal(targets.inHubTarget)} menit | Out Hub ${core.formatDecimal(targets.outHubTarget)} menit`;
    targetChip.textContent = state.loadWarnings.length
      ? `${baseTargetText} | Warning: ${state.loadWarnings.join(', ')}`
      : baseTargetText;
  }

  function setStatusPill(id, status) {
    const element = document.getElementById(id);
    if (!element) return;
    element.textContent = status;
    element.className = `status-pill ${status === 'Target' ? 'ok' : 'bad'}`;
  }

  function renderPerformance(filteredRows, range, targets) {
    const summary = core.summarizePerformance(filteredRows, targets);
    document.getElementById('perfTotalOrders').textContent = core.formatInteger(summary.totalOrders);
    document.getElementById('perfInHub').textContent = summary.avgInHubFormatted;
    document.getElementById('perfOutHub').textContent = summary.avgOutHubFormatted;
    document.getElementById('perfPickingCount').textContent = core.formatInteger(summary.pickingAnomalies.length);
    document.getElementById('perfDriverCount').textContent = core.formatInteger(summary.driverAnomalies.length);
    document.getElementById('perfPickingSummary').textContent = `${core.formatInteger(summary.pickingAnomalies.length)} baris`;
    document.getElementById('perfDriverSummary').textContent = `${core.formatInteger(summary.driverAnomalies.length)} baris`;
    document.getElementById('perfTargetInHubText').textContent = `${core.formatDecimal(targets.inHubTarget)} menit`;
    document.getElementById('perfTargetOutHubText').textContent = `${core.formatDecimal(targets.outHubTarget)} menit`;
    document.getElementById('perfRangeSummary').textContent = range.fromIso && range.toIso
      ? `${core.formatInteger(core.deriveComparisonPeriod(range.fromIso, range.toIso).totalDays)} hari`
      : '0 hari';
    setStatusPill('perfInHubStatus', summary.inHubStatus);
    setStatusPill('perfOutHubStatus', summary.outHubStatus);

    renderRows(document.getElementById('perfPickingBody'), summary.pickingAnomalies.slice(0, 100).map((row) => `
      <tr>
        <td>${escapeHtml(row.dateKey)}</td>
        <td>${escapeHtml(row.hubName)}</td>
        <td>${escapeHtml(row.orderId)}</td>
        <td>${escapeHtml(row.pickerName)}</td>
        <td>${core.formatDecimal(row.minutes)} menit</td>
      </tr>`).join(''), 5);

    renderRows(document.getElementById('perfDriverBody'), summary.driverAnomalies.slice(0, 100).map((row) => `
      <tr>
        <td>${escapeHtml(row.dateKey)}</td>
        <td>${escapeHtml(row.hubName)}</td>
        <td>${escapeHtml(row.orderId)}</td>
        <td>${escapeHtml(row.driverName)}</td>
        <td>${core.formatDecimal(row.minutes)} menit</td>
      </tr>`).join(''), 5);

    if (state.charts.performanceTrend) state.charts.performanceTrend.destroy();
    state.charts.performanceTrend = new Chart(document.getElementById('performanceTrendChart'), {
      type: 'line',
      data: {
        labels: summary.dailyInHub.map((item) => item.label),
        datasets: [
          { label: 'In Hub', data: summary.dailyInHub.map((item) => item.value), borderColor: '#2563eb', tension: 0.3 },
          { label: 'Out Hub', data: summary.dailyOutHub.map((item) => item.value), borderColor: '#0f766e', tension: 0.3 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
    });
  }

  function renderComplaint(filteredRows, range, targets) {
    const trend = core.buildComplaintTrend(filteredRows);
    const detail = core.buildComplaintDetail(filteredRows, targets.complaintTarget);
    const pickerAnomalies = core.buildComplaintAnomalies(filteredRows, 'Fulfillment Accuracy', 'pickerName');
    const driverAnomalies = core.buildComplaintAnomalies(filteredRows, 'Issue Pengiriman', 'driverName');

    const previousRange = range.fromIso && range.toIso ? core.deriveComparisonPeriod(range.fromIso, range.toIso) : null;
    const previousRows = previousRange
      ? core.filterRowsByDate(core.filterRowsByHub(state.complaintRows, getCurrentHub()), previousRange.previousFrom, previousRange.previousTo)
      : [];
    const comparison = core.buildComplaintComparison(filteredRows, previousRows);

    document.getElementById('complaintTotal').textContent = core.formatInteger(filteredRows.length);
    document.getElementById('complaintTypeCount').textContent = core.formatInteger(trend.length);
    document.getElementById('complaintPickerCount').textContent = core.formatInteger(pickerAnomalies.length);
    document.getElementById('complaintDriverCount').textContent = core.formatInteger(driverAnomalies.length);
    document.getElementById('complaintDetailSummary').textContent = `${core.formatInteger(detail.length)} baris`;
    document.getElementById('complaintPickerSummary').textContent = `${core.formatInteger(pickerAnomalies.length)} baris`;
    document.getElementById('complaintDriverSummary').textContent = `${core.formatInteger(driverAnomalies.length)} baris`;
    document.getElementById('comparisonSummary').textContent = previousRange
      ? `Bandingkan dengan ${core.formatDateLabelFromIso(previousRange.previousFrom)} - ${core.formatDateLabelFromIso(previousRange.previousTo)}`
      : 'Bandingkan dengan periode sebelumnya';

    renderRows(document.getElementById('complaintDetailBody'), detail.map((row) => `
      <tr>
        <td>${escapeHtml(row.complaintType)}</td>
        <td>${core.formatInteger(row.total)}</td>
        <td>${core.formatInteger(row.target)}</td>
        <td>${statusBadge(row.status)}</td>
      </tr>`).join(''), 4);

    renderRows(document.getElementById('complaintPickerBody'), pickerAnomalies.map((row) => `
      <tr>
        <td>${escapeHtml(row.name)}</td>
        <td>${core.formatInteger(row.total)}</td>
        <td>${escapeHtml(row.hubName)}</td>
      </tr>`).join(''), 3);

    renderRows(document.getElementById('complaintDriverBody'), driverAnomalies.map((row) => `
      <tr>
        <td>${escapeHtml(row.name)}</td>
        <td>${core.formatInteger(row.total)}</td>
        <td>${escapeHtml(row.hubName)}</td>
      </tr>`).join(''), 3);

    renderRows(document.getElementById('comparisonTableBody'), comparison.map((row) => `
      <tr>
        <td>${escapeHtml(row.complaintType)}</td>
        <td>${core.formatInteger(row.current)}</td>
        <td>${core.formatInteger(row.previous)}</td>
        <td>${row.delta > 0 ? '+' : ''}${core.formatInteger(row.delta)}</td>
        <td>${directionBadge(row.direction)}</td>
      </tr>`).join(''), 5);

    if (state.charts.complaintTrend) state.charts.complaintTrend.destroy();
    state.charts.complaintTrend = new Chart(document.getElementById('complaintTrendChart'), {
      type: 'bar',
      data: {
        labels: trend.map((item) => item.complaintType),
        datasets: [{ label: 'Total Complaint', data: trend.map((item) => item.total), backgroundColor: '#2563eb', borderRadius: 6 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    });

    if (state.charts.complaintComparison) state.charts.complaintComparison.destroy();
    state.charts.complaintComparison = new Chart(document.getElementById('complaintComparisonChart'), {
      type: 'bar',
      data: {
        labels: comparison.map((item) => item.complaintType),
        datasets: [
          { label: 'Current', data: comparison.map((item) => item.current), backgroundColor: '#0f766e', borderRadius: 6 },
          { label: 'Previous', data: comparison.map((item) => item.previous), backgroundColor: '#cbd5e1', borderRadius: 6 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
    });
  }

  function renderProductivity(range) {
    const hub = getCurrentHub();
    const pickerRows = core.filterRowsByHub(core.filterRowsByDate(state.pickerRows, range.fromIso, range.toIso), hub);
    const driverRows = core.filterRowsByHub(core.filterRowsByDate(state.driverRows, range.fromIso, range.toIso), hub);
    const pickerSummary = core.summarizeProductivity(pickerRows);
    const driverSummary = core.summarizeProductivity(driverRows);
    const topPicker = pickerSummary.ranking[0];
    const topDriver = driverSummary.ranking[0];

    document.getElementById('prodPickerOrders').textContent = core.formatInteger(pickerSummary.totalOrders);
    document.getElementById('prodDriverOrders').textContent = core.formatInteger(driverSummary.totalOrders);
    document.getElementById('prodTopPicker').textContent = topPicker ? topPicker.staffName : '-';
    document.getElementById('prodTopPickerMeta').textContent = topPicker ? `${core.formatInteger(topPicker.totalOrder)} order • ${topPicker.hubName}` : 'Belum ada data';
    document.getElementById('prodTopDriver').textContent = topDriver ? topDriver.staffName : '-';
    document.getElementById('prodTopDriverMeta').textContent = topDriver ? `${core.formatInteger(topDriver.totalOrder)} order • ${topDriver.hubName}` : 'Belum ada data';
    document.getElementById('prodPickerSummary').textContent = `${core.formatInteger(pickerSummary.ranking.length)} baris`;
    document.getElementById('prodDriverSummary').textContent = `${core.formatInteger(driverSummary.ranking.length)} baris`;

    renderRows(document.getElementById('prodPickerBody'), pickerSummary.ranking.slice(0, 50).map((row) => `
      <tr>
        <td>${escapeHtml(row.staffName)}</td>
        <td>${escapeHtml(row.hubName)}</td>
        <td>${core.formatInteger(row.totalOrder)}</td>
        <td>${core.formatDecimal(row.workingHours)} jam</td>
      </tr>`).join(''), 4);

    renderRows(document.getElementById('prodDriverBody'), driverSummary.ranking.slice(0, 50).map((row) => `
      <tr>
        <td>${escapeHtml(row.staffName)}</td>
        <td>${escapeHtml(row.hubName)}</td>
        <td>${core.formatInteger(row.totalOrder)}</td>
        <td>${core.formatDecimal(row.workingHours)} jam</td>
      </tr>`).join(''), 4);
  }

  function renderRaport(range) {
    const rows = core.filterRowsByHub(core.filterRowsByDate(state.staffRows, range.fromIso, range.toIso), getCurrentHub());
    const summary = core.summarizeStaff(rows);

    document.getElementById('staffTotal').textContent = core.formatInteger(summary.totalStaff);
    document.getElementById('staffPresent').textContent = core.formatInteger(summary.presentCount);
    document.getElementById('staffLate').textContent = core.formatInteger(summary.lateCount);
    document.getElementById('staffAvgTenure').textContent = summary.avgTenure == null ? '-' : `${core.formatDecimal(summary.avgTenure)} hari`;
    document.getElementById('staffSummary').textContent = `${core.formatInteger(rows.length)} baris`;

    renderRows(document.getElementById('staffBody'), rows.slice(0, 100).map((row) => `
      <tr>
        <td>${escapeHtml(row.staffName)}</td>
        <td>${escapeHtml(row.hubName)}</td>
        <td>${escapeHtml(row.role)}</td>
        <td>${escapeHtml(row.attendanceStatus)}</td>
        <td>${row.tenureDays == null ? '-' : core.formatInteger(row.tenureDays)}</td>
      </tr>`).join(''), 5);
  }

  function renderActiveTab() {
    const targets = getTargets();
    const range = getCurrentDateRange();
    updateHeader(range, targets);

    if (state.activeTab === 'performance') {
      renderPerformance(core.filterRowsByHub(core.filterRowsByDate(state.performanceRows, range.fromIso, range.toIso), getCurrentHub()), range, targets);
      return;
    }

    if (state.activeTab === 'complaint') {
      renderComplaint(core.filterRowsByHub(core.filterRowsByDate(state.complaintRows, range.fromIso, range.toIso), getCurrentHub()), range, targets);
      return;
    }

    if (state.activeTab === 'productivity') {
      renderProductivity(range);
      return;
    }

    if (state.activeTab === 'raport') {
      renderRaport(range);
    }
  }

  function setActiveTab(tabName) {
    state.activeTab = tabName;
    pageTitle.textContent = tabTitles[tabName] || 'Dashboard';
    navItems.forEach((item) => item.classList.toggle('active', item.dataset.tab === tabName));
    tabPanels.forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tabName}`));
    fillDateSelects(getDateOptionsForTab(tabName));
    renderActiveTab();
  }

  async function initialize() {
    if (window.location.protocol === 'file:') {
      throw new Error(getLocalServerHint());
    }

    scopeChip.textContent = 'Mengambil data dari Google Sheets...';

    const results = await Promise.allSettled([
      fetchSheet(SHEETS.performance),
      fetchSheet(SHEETS.complaint),
      fetchSheet(SHEETS.prodPicker),
      fetchSheet(SHEETS.prodDriver),
      fetchSheet(SHEETS.staff),
    ]);

    const [performanceResult, complaintResult, prodPickerResult, prodDriverResult, staffResult] = results;
    const settledSheets = [
      { key: 'performance', label: 'Performance', result: performanceResult, normalize: core.normalizePerformanceRows },
      { key: 'complaint', label: 'Complaint', result: complaintResult, normalize: core.normalizeComplaintRows },
      { key: 'prodPicker', label: 'Productivity Picker', result: prodPickerResult, normalize: core.normalizeProductivityRows },
      { key: 'prodDriver', label: 'Productivity Driver', result: prodDriverResult, normalize: core.normalizeProductivityRows },
      { key: 'staff', label: 'Raport Mitra', result: staffResult, normalize: core.normalizeStaffRows },
    ];

    state.loadWarnings = settledSheets
      .filter((item) => item.result.status !== 'fulfilled')
      .map((item) => item.label);

    if (state.loadWarnings.length === settledSheets.length) {
      throw new Error('Semua request Google Sheets gagal. Periksa akses sheet, koneksi internet, atau jalankan dashboard lewat local server.');
    }

    state.performanceRows = performanceResult.status === 'fulfilled' ? core.normalizePerformanceRows(core.parseCsv(performanceResult.value)) : [];
    state.complaintRows = complaintResult.status === 'fulfilled' ? core.normalizeComplaintRows(core.parseCsv(complaintResult.value)) : [];
    state.pickerRows = prodPickerResult.status === 'fulfilled' ? core.normalizeProductivityRows(core.parseCsv(prodPickerResult.value)) : [];
    state.driverRows = prodDriverResult.status === 'fulfilled' ? core.normalizeProductivityRows(core.parseCsv(prodDriverResult.value)) : [];
    state.staffRows = staffResult.status === 'fulfilled' ? core.normalizeStaffRows(core.parseCsv(staffResult.value)) : [];

    fillDateSelects(getDateOptionsForTab(state.activeTab));
    fillHubSelect();
    renderActiveTab();
  }

  [filterFrom, filterTo, filterHub].forEach((element) => {
    element.addEventListener('change', () => {
      if (filterFrom.value > filterTo.value) filterTo.value = filterFrom.value;
      renderActiveTab();
    });
  });

  [targetComplaint, targetInHub, targetOutHub].forEach((element) => {
    ['input', 'change'].forEach((eventName) => element.addEventListener(eventName, renderActiveTab));
  });

  navItems.forEach((item) => {
    item.addEventListener('click', () => setActiveTab(item.dataset.tab));
  });

  initialize().catch((error) => {
    console.error(error);
    scopeChip.textContent = 'Gagal mengambil data dari Google Sheets';
    targetChip.textContent = error.message || 'Periksa akses Google Sheet dan koneksi internet';
  });
}());
