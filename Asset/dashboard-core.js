(function () {
  const monthMap = {
    Jan: 0,
    Feb: 1,
    Mar: 2,
    Apr: 3,
    May: 4,
    Jun: 5,
    Jul: 6,
    Aug: 7,
    Sep: 8,
    Oct: 9,
    Nov: 10,
    Dec: 11,
  };

  function normalizeSpaces(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim();
  }

  function parseCsv(rawCsv) {
    const text = String(rawCsv ?? '').replace(/^\uFEFF/, '');
    if (!text.trim()) return [];

    const rows = [];
    let row = [];
    let cell = '';
    let insideQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      const nextChar = text[index + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          cell += '"';
          index += 1;
        } else {
          insideQuotes = !insideQuotes;
        }
        continue;
      }

      if (char === ',' && !insideQuotes) {
        row.push(cell);
        cell = '';
        continue;
      }

      if ((char === '\n' || char === '\r') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        continue;
      }

      cell += char;
    }

    row.push(cell);
    rows.push(row);

    const filtered = rows.filter((item) => item.some((value) => String(value).trim() !== ''));
    if (!filtered.length) return [];

    const headers = filtered[0].map((header) => normalizeSpaces(header));
    return filtered.slice(1).map((values) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = values[index] ?? '';
      });
      return record;
    });
  }

  function parseNumber(value) {
    const normalized = String(value ?? '').replace(/,/g, '').trim();
    if (!normalized || normalized === '-') return null;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function parseDateOnly(value) {
    const normalized = normalizeSpaces(value);
    if (!normalized) return null;
    const match = normalized.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
    if (!match) return null;
    const month = monthMap[match[2]];
    if (month == null) return null;
    return new Date(Number(match[3]), month, Number(match[1]));
  }

  function parseDateTime(value) {
    const normalized = normalizeSpaces(value);
    if (!normalized) return null;
    const match = normalized.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4}),\s*(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) return null;
    const month = monthMap[match[2]];
    if (month == null) return null;
    return new Date(
      Number(match[3]),
      month,
      Number(match[1]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6] || 0)
    );
  }

  function toIsoDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function formatDateLabelFromIso(isoDate) {
    if (!isoDate) return '-';
    const date = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function formatInteger(value) {
    return Number(value || 0).toLocaleString('id-ID');
  }

  function formatDecimal(value, digits = 2) {
    if (value == null || Number.isNaN(value)) return '-';
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function average(values) {
    const valid = values.filter((value) => value != null && !Number.isNaN(value));
    if (!valid.length) return null;
    return valid.reduce((sum, value) => sum + value, 0) / valid.length;
  }

  function sumNumbers(values) {
    const valid = values.filter((value) => value != null && !Number.isNaN(value));
    if (!valid.length) return null;
    return valid.reduce((sum, value) => sum + value, 0);
  }

  function uniqueValues(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function buildHubOptions() {
    const rows = Array.from(arguments).flat();
    const hubs = uniqueValues(rows.map((row) => normalizeSpaces(row.hubName))).sort((a, b) => a.localeCompare(b));
    return ['all', ...hubs];
  }

  function filterRowsByHub(rows, hubName) {
    if (!hubName || hubName === 'all') return rows;
    return rows.filter((row) => normalizeSpaces(row.hubName) === hubName);
  }

  function filterRowsByDate(rows, fromIso, toIso) {
    if (!fromIso || !toIso) return rows;
    return rows.filter((row) => row.isoDate && row.isoDate >= fromIso && row.isoDate <= toIso);
  }

  function mapCounts(rows, keyGetter) {
    const map = new Map();
    rows.forEach((row) => {
      const key = keyGetter(row);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }

  function buildDailySeries(rows, valueGetter) {
    const dailyMap = new Map();
    rows.forEach((row) => {
      if (!row.isoDate) return;
      if (!dailyMap.has(row.isoDate)) dailyMap.set(row.isoDate, []);
      dailyMap.get(row.isoDate).push(valueGetter(row));
    });

    return [...dailyMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([isoDate, values]) => ({
        isoDate,
        label: formatDateLabelFromIso(isoDate),
        value: average(values) || 0,
      }));
  }

  function normalizePerformanceRows(rawRows) {
    const sourceRows = Array.isArray(rawRows) ? rawRows : parseCsv(rawRows);
    return sourceRows.map((row) => {
      const date = parseDateOnly(row.Date);
      const paymentToPicking = parseNumber(row.payment_to_picking);
      const pickingToPacking = parseNumber(row.picking_to_packing);
      const packingToWaitingDriver = parseNumber(row.packing_to_waiting_driver);
      const waitingDriver = parseNumber(row.waiting_driver);
      const waitingDriverToOnDelivery = parseNumber(row.waiting_driver_to_on_delivery);
      const onDeliveryToArrived = parseNumber(row.on_delivery_to_arrived || row.in_transit_to_delivery);
      const arrivedToCompleted = parseNumber(row.arrived_to_completed);
      const paymentToFulfill = parseNumber(row.payment_to_fulfill);

      return {
        isoDate: toIsoDate(date),
        dateKey: normalizeSpaces(row.Date),
        hubName: normalizeSpaces(row['Location Name']) || '-',
        orderId: normalizeSpaces(row['Order ID']),
        pickerName: normalizeSpaces(row.picker_name) || '-',
        driverName: normalizeSpaces(row['Driver Name']) || normalizeSpaces(row.external_driver_name) || '-',
        paymentToPicking,
        pickingToPacking,
        packingToWaitingDriver,
        waitingDriver,
        waitingDriverToOnDelivery,
        onDeliveryToArrived,
        arrivedToCompleted,
        paymentToFulfill,
        inHub: sumNumbers([paymentToPicking, pickingToPacking, packingToWaitingDriver]),
        outHub: sumNumbers([waitingDriver, waitingDriverToOnDelivery, onDeliveryToArrived, arrivedToCompleted]),
      };
    }).filter((row) => row.isoDate);
  }

  function normalizeComplaintRows(rawRows) {
    const sourceRows = Array.isArray(rawRows) ? rawRows : parseCsv(rawRows);
    return sourceRows.map((row) => {
      const date = parseDateOnly(row.date_key);
      return {
        isoDate: toIsoDate(date),
        dateKey: normalizeSpaces(row.date_key),
        hubName: normalizeSpaces(row.hub_name) || '-',
        complaintType: normalizeSpaces(row.tipe_complaint) || 'Tanpa Tipe',
        pickerName: normalizeSpaces(row.picker_name) || '-',
        driverName: normalizeSpaces(row.driver_name) || '-',
      };
    }).filter((row) => row.isoDate);
  }

  function normalizeProductivityRows(rawRows) {
    const sourceRows = Array.isArray(rawRows) ? rawRows : parseCsv(rawRows);
    return sourceRows.map((row) => {
      const date = parseDateOnly(row['Reimbursement Date'] || row['Date Shift']);
      return {
        isoDate: toIsoDate(date),
        dateKey: normalizeSpaces(row['Reimbursement Date'] || row['Date Shift']),
        hubName: normalizeSpaces(row['Schedule Location Name']) || '-',
        staffId: normalizeSpaces(row['Staff ID']),
        staffName: normalizeSpaces(row['Staff Name']) || '-',
        totalOrder: parseNumber(row['Total Order']) || 0,
        workingHours: parseNumber(row['Working Hours']) || 0,
      };
    }).filter((row) => row.isoDate);
  }

  function normalizeStaffRows(rawRows) {
    const sourceRows = Array.isArray(rawRows) ? rawRows : parseCsv(rawRows);
    return sourceRows.map((row) => {
      const date = parseDateOnly(row['Date Key']);
      const joinDate = parseDateOnly(row.drivers_join_date);
      const tenureDays = joinDate && date ? Math.max(0, Math.round((date.getTime() - joinDate.getTime()) / 86400000)) : null;
      return {
        isoDate: toIsoDate(date),
        hubName: normalizeSpaces(row['Schedule Location Name'] || row['MP Location Name']) || '-',
        staffId: normalizeSpaces(row['Staff ID']),
        staffName: normalizeSpaces(row['Staff Name']) || '-',
        role: normalizeSpaces(row['Schedule Role']) || '-',
        attendanceStatus: normalizeSpaces(row['Attendance Status']) || '-',
        tenureDays,
      };
    }).filter((row) => row.isoDate);
  }

  function summarizePerformance(rows, targets) {
    const totalOrders = uniqueValues(rows.map((row) => row.orderId)).length;
    const avgInHub = average(rows.map((row) => row.inHub));
    const avgOutHub = average(rows.map((row) => row.outHub));

    const pickingAnomalies = rows
      .filter((row) => row.pickingToPacking != null && row.pickingToPacking > 3)
      .map((row) => ({
        dateKey: row.dateKey,
        hubName: row.hubName,
        orderId: row.orderId,
        pickerName: row.pickerName,
        minutes: row.pickingToPacking,
      }));

    const driverAnomalies = rows
      .filter((row) => row.paymentToFulfill != null && row.paymentToFulfill > 29.9)
      .map((row) => ({
        dateKey: row.dateKey,
        hubName: row.hubName,
        orderId: row.orderId,
        driverName: row.driverName,
        minutes: row.paymentToFulfill,
      }));

    return {
      totalOrders,
      avgInHub,
      avgOutHub,
      avgInHubFormatted: formatDecimal(avgInHub),
      avgOutHubFormatted: formatDecimal(avgOutHub),
      inHubStatus: avgInHub != null && avgInHub <= targets.inHubTarget ? 'Target' : 'Tidak Target',
      outHubStatus: avgOutHub != null && avgOutHub <= targets.outHubTarget ? 'Target' : 'Tidak Target',
      pickingAnomalies,
      driverAnomalies,
      dailyInHub: buildDailySeries(rows, (row) => row.inHub),
      dailyOutHub: buildDailySeries(rows, (row) => row.outHub),
    };
  }

  function buildComplaintTrend(rows) {
    return [...mapCounts(rows, (row) => row.complaintType).entries()]
      .map(([complaintType, total]) => ({ complaintType, total }))
      .sort((a, b) => b.total - a.total || a.complaintType.localeCompare(b.complaintType));
  }

  function buildComplaintDetail(rows, target) {
    return buildComplaintTrend(rows).map((item) => ({
      complaintType: item.complaintType,
      total: item.total,
      target,
      status: item.total <= target ? 'Target' : 'Tidak Target',
    }));
  }

  function buildComplaintAnomalies(rows, complaintType, fieldName) {
    const grouped = new Map();
    rows.filter((row) => row.complaintType === complaintType).forEach((row) => {
      const personName = normalizeSpaces(row[fieldName]);
      if (!personName || personName === '-') return;
      const key = `${personName}__${row.hubName}`;
      if (!grouped.has(key)) grouped.set(key, { name: personName, hubName: row.hubName, total: 0 });
      grouped.get(key).total += 1;
    });

    return [...grouped.values()]
      .filter((item) => item.total > 2)
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }

  function shiftIsoDate(isoDate, days) {
    const date = new Date(`${isoDate}T00:00:00`);
    date.setDate(date.getDate() + days);
    return toIsoDate(date);
  }

  function inclusiveDiffDays(fromIso, toIso) {
    const from = new Date(`${fromIso}T00:00:00`);
    const to = new Date(`${toIso}T00:00:00`);
    return Math.round((to.getTime() - from.getTime()) / 86400000) + 1;
  }

  function deriveComparisonPeriod(fromIso, toIso) {
    const totalDays = inclusiveDiffDays(fromIso, toIso);
    const previousTo = shiftIsoDate(fromIso, -1);
    const previousFrom = shiftIsoDate(previousTo, -(totalDays - 1));
    return { totalDays, previousFrom, previousTo };
  }

  function buildComplaintComparison(currentRows, previousRows) {
    const currentMap = mapCounts(currentRows, (row) => row.complaintType);
    const previousMap = mapCounts(previousRows, (row) => row.complaintType);
    const keys = uniqueValues([...currentMap.keys(), ...previousMap.keys()]);
    return keys.map((complaintType) => {
      const current = currentMap.get(complaintType) || 0;
      const previous = previousMap.get(complaintType) || 0;
      let direction = 'flat';
      if (current > previous) direction = 'up';
      if (current < previous) direction = 'down';
      return { complaintType, current, previous, delta: current - previous, direction };
    }).sort((a, b) => b.current - a.current || a.complaintType.localeCompare(b.complaintType));
  }

  function summarizeProductivity(rows) {
    const grouped = new Map();
    rows.forEach((row) => {
      const key = `${row.staffName}__${row.hubName}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          staffName: row.staffName,
          hubName: row.hubName,
          totalOrder: 0,
          workingHours: 0,
        });
      }
      const current = grouped.get(key);
      current.totalOrder += row.totalOrder || 0;
      current.workingHours += row.workingHours || 0;
    });

    const ranking = [...grouped.values()].sort((a, b) => b.totalOrder - a.totalOrder || a.staffName.localeCompare(b.staffName));
    const totalOrders = ranking.reduce((sum, item) => sum + item.totalOrder, 0);
    return { totalOrders, ranking };
  }

  function summarizeStaff(rows) {
    const totalStaff = uniqueValues(rows.map((row) => row.staffId || row.staffName)).length;
    const presentCount = rows.filter((row) => row.attendanceStatus && row.attendanceStatus !== '-').length;
    const lateCount = rows.filter((row) => /late/i.test(row.attendanceStatus)).length;
    const avgTenure = average(rows.map((row) => row.tenureDays));
    return { totalStaff, presentCount, lateCount, avgTenure };
  }

  window.DashboardCore = {
    parseCsv,
    uniqueValues,
    buildHubOptions,
    filterRowsByHub,
    filterRowsByDate,
    normalizePerformanceRows,
    normalizeComplaintRows,
    normalizeProductivityRows,
    normalizeStaffRows,
    summarizePerformance,
    buildComplaintTrend,
    buildComplaintDetail,
    buildComplaintAnomalies,
    deriveComparisonPeriod,
    buildComplaintComparison,
    summarizeProductivity,
    summarizeStaff,
    formatDateLabelFromIso,
    formatInteger,
    formatDecimal,
  };
}());
