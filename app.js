(function () {
  'use strict';

  var STORAGE_KEY = 'weekly_checkin_gift_app_v1';
  var HOME_OWNER_ID = 'zhengzheng_home';
  var WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  var DEFAULT_GIFTS = [
    { id: 'gift_icecream', icon: '🍦', name: '吃一个喜欢的冰淇淋/甜点', description: '选一个最爱的口味，甜甜地奖励认真打卡的自己' },
    { id: 'gift_movie', icon: '🎬', name: '看一场喜欢的动画/电影', description: '挑一部超想看的动画片，开心享受快乐时光' },
    { id: 'gift_meal', icon: '🍟', name: '吃一顿期待的美食', description: '点一份平时最期待的美味大餐犒劳自己' },
    { id: 'gift_play', icon: '🎮', name: '自由玩耍/游戏时间', description: '事情做完后，痛痛快快玩一局喜欢的游戏' },
    { id: 'gift_book', icon: '📚', name: '买一本喜欢的绘本/漫画', description: '挑一本有趣的故事书或漫画带回家' },
    { id: 'gift_toy', icon: '🧸', name: '挑一个小玩具/心愿贴纸', description: '从心愿清单里选一件小礼物送给自己' }
  ];

  var state = {
    realData: loadRealData(),
    demoMode: false,
    demoWeekday: 6, // 默认演示周六
    demoData: null,
    pendingGiftId: null,
    viewWeekOffset: 0, // 0=本周, -1=上周, +1=下周
    backend: null,
    cloudSyncStatus: ''
  };

  // DOM 引用
  var els = {
    demoBanner: document.getElementById('demo-banner'),
    demoWeekdaySelect: document.getElementById('demo-weekday-select'),
    demoFillWeekBtn: document.getElementById('demo-fill-week-btn'),
    demoExitBtn: document.getElementById('demo-exit-btn'),
    toggleDemoBtn: document.getElementById('toggle-demo-btn'),
    openGiftManagerBtn: document.getElementById('open-gift-manager-btn'),
    addGiftInlineBtn: document.getElementById('add-gift-inline-btn'),

    cloudSyncBar: document.getElementById('cloud-sync-bar'),
    cloudSyncBadge: document.getElementById('cloud-sync-badge'),
    cloudSyncText: document.getElementById('cloud-sync-text'),
    cloudSyncNowBtn: document.getElementById('cloud-sync-now-btn'),

    cyclePill: document.getElementById('cycle-pill'),
    heroDateHeading: document.getElementById('hero-date-heading'),
    heroStatusDesc: document.getElementById('hero-status-desc'),
    weekCountNum: document.getElementById('week-count-num'),
    checkinBtn: document.getElementById('checkin-btn'),
    checkinBtnIcon: document.getElementById('checkin-btn-icon'),
    checkinBtnText: document.getElementById('checkin-btn-text'),
    openMakeupBtn: document.getElementById('open-makeup-btn'),
    undoCheckinBtn: document.getElementById('undo-checkin-btn'),
    jumpGiftBtn: document.getElementById('jump-gift-btn'),
    heroSettlementBanner: document.getElementById('hero-settlement-banner'),

    weekRangeSubtitle: document.getElementById('week-range-subtitle'),
    weekProgressFill: document.getElementById('week-progress-fill'),
    weekProgressLabel: document.getElementById('week-progress-label'),
    weekPrevBtn: document.getElementById('week-prev-btn'),
    weekNextBtn: document.getElementById('week-next-btn'),
    weekTodayBtn: document.getElementById('week-today-btn'),
    weekNavLabel: document.getElementById('week-nav-label'),
    weekSummaryPill: document.getElementById('week-summary-pill'),
    weekMakeupBtn: document.getElementById('week-makeup-btn'),
    weekOverviewStrip: document.getElementById('week-overview-strip'),
    weekDaysGrid: document.getElementById('week-days-grid'),
    demoGridTip: document.getElementById('demo-grid-tip'),

    giftSection: document.getElementById('gift-section'),
    giftSectionSub: document.getElementById('gift-section-sub'),
    giftGrid: document.getElementById('gift-grid'),

    statTotalDays: document.getElementById('stat-total-days'),
    statFullWeeks: document.getElementById('stat-full-weeks'),
    statGiftsClaimed: document.getElementById('stat-gifts-claimed'),
    historyList: document.getElementById('history-list'),
    resetAllBtn: document.getElementById('reset-all-btn'),

    giftModal: document.getElementById('gift-modal'),
    closeGiftModalBtn: document.getElementById('close-gift-modal-btn'),
    giftForm: document.getElementById('gift-form'),
    giftEditId: document.getElementById('gift-edit-id'),
    giftIconInput: document.getElementById('gift-icon-input'),
    giftNameInput: document.getElementById('gift-name-input'),
    giftDescInput: document.getElementById('gift-desc-input'),
    giftFormSubmit: document.getElementById('gift-form-submit'),
    giftFormCancel: document.getElementById('gift-form-cancel'),
    restoreDefaultGiftsBtn: document.getElementById('restore-default-gifts-btn'),
    manageGiftList: document.getElementById('manage-gift-list'),

    celebrateModal: document.getElementById('celebrate-modal'),
    celebrateEmoji: document.getElementById('celebrate-emoji'),
    celebrateTitle: document.getElementById('celebrate-title'),
    celebrateDesc: document.getElementById('celebrate-desc'),
    celebrateConfirmBtn: document.getElementById('celebrate-confirm-btn'),
    celebrateCloseBtn: document.getElementById('celebrate-close-btn'),

    makeupModal: document.getElementById('makeup-modal'),
    closeMakeupModalBtn: document.getElementById('close-makeup-modal-btn'),
    makeupWeekLabel: document.getElementById('makeup-week-label'),
    makeupWeekList: document.getElementById('makeup-week-list'),
    makeupDateForm: document.getElementById('makeup-date-form'),
    makeupDateInput: document.getElementById('makeup-date-input'),
    makeupFeedback: document.getElementById('makeup-feedback'),

    confettiCanvas: document.getElementById('confetti-canvas')
  };

  /* ---------------- 日期工具（严格本地时区） ---------------- */

  function cloneStartOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function formatDateKey(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function parseDateKey(dateKey) {
    if (!dateKey || typeof dateKey !== 'string') return null;
    var parts = dateKey.split('-');
    if (parts.length !== 3) return null;
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!y || !m || !d) return null;
    var parsed = new Date(y, m - 1, d);
    if (isNaN(parsed.getTime()) || formatDateKey(parsed) !== dateKey) return null;
    return parsed;
  }

  function formatShortDate(date) {
    return (date.getMonth() + 1) + '月' + date.getDate() + '日';
  }

  function formatSlashDate(date) {
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return m + '/' + d;
  }

  function formatTimeHHMM(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function getMondayOfCycle(date) {
    var base = cloneStartOfDay(date);
    var day = base.getDay(); // 0=周日, 1=周一, ..., 6=周六
    var offset = day === 0 ? -6 : 1 - day;
    return addDays(base, offset);
  }

  function getWeekDays(mondayDate) {
    var days = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(mondayDate, i);
      days.push({
        index: i, // 0=周一 .. 5=周六, 6=周日
        date: d,
        key: formatDateKey(d),
        weekdayLabel: WEEKDAY_NAMES[d.getDay()],
        shortLabel: formatSlashDate(d),
        isRest: i === 6
      });
    }
    return days;
  }

  function getEffectiveToday() {
    var realToday = cloneStartOfDay(new Date());
    if (!state.demoMode) {
      return realToday;
    }
    var realMonday = getMondayOfCycle(realToday);
    var offset = state.demoWeekday === 0 ? 6 : state.demoWeekday - 1;
    return addDays(realMonday, offset);
  }

  /* ---------------- 数据持久化 ---------------- */

  function cloneDefaults() {
    return DEFAULT_GIFTS.map(function (g) {
      return { id: g.id, icon: g.icon, name: g.name, description: g.description };
    });
  }

  function createEmptyStore() {
    return {
      checkIns: {},
      gifts: cloneDefaults(),
      claims: []
    };
  }

  function loadRealData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyStore();
      var parsed = JSON.parse(raw);
      return {
        checkIns: parsed && typeof parsed.checkIns === 'object' && parsed.checkIns ? parsed.checkIns : {},
        gifts: Array.isArray(parsed && parsed.gifts) && parsed.gifts.length > 0 ? parsed.gifts : cloneDefaults(),
        claims: Array.isArray(parsed && parsed.claims) ? parsed.claims : []
      };
    } catch (e) {
      return createEmptyStore();
    }
  }

  function saveActiveData() {
    if (state.demoMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.realData));
    } catch (e) {
      // 忽略无痕模式或配额限制错误
    }
  }

  function getActiveData() {
    return state.demoMode ? state.demoData : state.realData;
  }

  /* ---------------- AWS Amplify Gen 3 云同步 ---------------- */

  function isCloudEnabled() {
    return Boolean(state.backend);
  }

  function renderCloudBar() {
    if (!state.backend) {
      els.cloudSyncBar.classList.add('hidden');
      return;
    }

    els.cloudSyncBar.classList.remove('hidden');
    els.cloudSyncBar.classList.add('is-connected');
    els.cloudSyncBadge.textContent = '☁️ 云端自动同步';
    els.cloudSyncText.textContent = state.cloudSyncStatus || '手机、平板、电脑打开即同步（免登录）';
  }

  function formatCloudError(err) {
    if (!err) return '未知错误';
    if (typeof err === 'string') return err;
    return err.message || err.code || '请求失败';
  }

  function runCloudOp(fn, label) {
    if (!isCloudEnabled() || state.demoMode) return Promise.resolve();
    state.cloudSyncStatus = (label || '正在同步') + '...';
    renderCloudBar();

    return Promise.resolve()
      .then(fn)
      .then(function (res) {
        if (res && res.error) {
          throw res.error;
        }
        var nowText = formatTimeHHMM(new Date().toISOString());
        state.cloudSyncStatus = '已同步至云端 (' + nowText + ')';
        renderCloudBar();
      })
      .catch(function (err) {
        state.cloudSyncStatus = '云端同步异常：' + formatCloudError(err);
        renderCloudBar();
      });
  }

  function uploadStoreToCloud(store) {
    if (!isCloudEnabled()) return Promise.resolve();
    var ownerId = HOME_OWNER_ID;
    var tasks = [];

    var checkInRows = Object.keys(store.checkIns).map(function (dateKey) {
      return {
        owner_id: ownerId,
        date_key: dateKey,
        checked_at: store.checkIns[dateKey] || new Date().toISOString()
      };
    });
    if (checkInRows.length > 0) {
      tasks.push(
        state.backend.from('check_ins').upsert(checkInRows, { onConflict: 'owner_id,date_key' })
      );
    }

    var giftRows = (store.gifts && store.gifts.length > 0 ? store.gifts : cloneDefaults()).map(function (g, idx) {
      return {
        owner_id: ownerId,
        id: g.id,
        icon: g.icon || '🎁',
        name: g.name,
        description: g.description || '',
        sort_order: idx
      };
    });
    if (giftRows.length > 0) {
      tasks.push(
        state.backend.from('gifts').upsert(giftRows, { onConflict: 'owner_id,id' })
      );
    }

    var claimRows = (store.claims || []).map(function (c) {
      return {
        owner_id: ownerId,
        week_key: c.weekKey,
        week_label: c.weekLabel,
        gift_id: c.giftId,
        gift_name: c.giftName,
        gift_icon: c.giftIcon || '🎁',
        claimed_at: c.claimedAt || new Date().toISOString()
      };
    });
    if (claimRows.length > 0) {
      tasks.push(
        state.backend.from('claims').upsert(claimRows, { onConflict: 'owner_id,week_key' })
      );
    }

    return Promise.all(tasks).then(function (results) {
      for (var i = 0; i < results.length; i++) {
        if (results[i] && results[i].error) throw results[i].error;
      }
    });
  }

  function syncFromCloud(opts) {
    if (!isCloudEnabled()) return Promise.resolve();
    opts = opts || {};
    state.cloudSyncStatus = '正在从云端同步...';
    renderCloudBar();

    return Promise.all([
      state.backend.from('check_ins').select('date_key,checked_at').eq('owner_id', HOME_OWNER_ID),
      state.backend.from('gifts').select('id,icon,name,description,sort_order').eq('owner_id', HOME_OWNER_ID).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      state.backend.from('claims').select('week_key,week_label,gift_id,gift_name,gift_icon,claimed_at').eq('owner_id', HOME_OWNER_ID)
    ])
      .then(function (results) {
        for (var i = 0; i < results.length; i++) {
          if (results[i].error) throw results[i].error;
        }

        var checkInRows = results[0].data || [];
        var giftRows = results[1].data || [];
        var claimRows = results[2].data || [];

        if (checkInRows.length === 0 && giftRows.length === 0 && claimRows.length === 0 && opts.migrateLocalIfCloudEmpty) {
          var localSnapshot = loadRealData();
          return uploadStoreToCloud(localSnapshot).then(function () {
            state.realData = localSnapshot;
            saveActiveData();
            state.cloudSyncStatus = '已将本地记录同步至云端';
            renderAll();
            renderCloudBar();
          });
        }

        var nextCheckIns = {};
        checkInRows.forEach(function (r) {
          nextCheckIns[r.date_key] = r.checked_at;
        });

        var nextGifts = giftRows.map(function (g) {
          return {
            id: g.id,
            icon: g.icon || '🎁',
            name: g.name,
            description: g.description || ''
          };
        });

        var ensureGiftsPromise = Promise.resolve();
        if (nextGifts.length === 0) {
          nextGifts = cloneDefaults();
          var ownerId = HOME_OWNER_ID;
          ensureGiftsPromise = state.backend.from('gifts').upsert(
            nextGifts.map(function (g, idx) {
              return {
                owner_id: ownerId,
                id: g.id,
                icon: g.icon,
                name: g.name,
                description: g.description,
                sort_order: idx
              };
            }),
            { onConflict: 'owner_id,id' }
          );
        }

        var nextClaims = claimRows.map(function (c) {
          return {
            weekKey: c.week_key,
            weekLabel: c.week_label,
            giftId: c.gift_id,
            giftName: c.gift_name,
            giftIcon: c.gift_icon || '🎁',
            claimedAt: c.claimed_at
          };
        });

        return ensureGiftsPromise.then(function () {
          state.realData = {
            checkIns: nextCheckIns,
            gifts: nextGifts,
            claims: nextClaims
          };
          saveActiveData();
          var nowText = formatTimeHHMM(new Date().toISOString());
          state.cloudSyncStatus = '已与云端同步 (' + nowText + ')';
          renderAll();
          renderCloudBar();
        });
      })
      .catch(function (err) {
        state.cloudSyncStatus = '云端同步失败：' + formatCloudError(err);
        renderCloudBar();
      });
  }

  function initCloudClient() {
    var cfg = window.AMPLIFY_CONFIG;
    if (!cfg || !cfg.url || !cfg.key) return;
    if (!window.AmplifyGen3 || typeof window.AmplifyGen3.createClient !== 'function') return;

    state.backend = window.AmplifyGen3.createClient(cfg.url, cfg.key);
    renderCloudBar();
    syncFromCloud({ migrateLocalIfCloudEmpty: true });
  }

  /* ---------------- 周期计算 ---------------- */

  function formatWeekOffsetTag(offset) {
    if (offset === 0) return '本周';
    if (offset === -1) return '上周';
    if (offset === 1) return '下周';
    if (offset < -1) return Math.abs(offset) + '周前';
    return offset + '周后';
  }

  function buildWeekSummary(data, monday) {
    var saturday = addDays(monday, 5);
    var weekKey = formatDateKey(monday);
    var weekDays = getWeekDays(monday);

    var checkedCount = 0;
    for (var i = 0; i < 6; i++) {
      if (data.checkIns[weekDays[i].key]) {
        checkedCount += 1;
      }
    }

    var claim = null;
    for (var k = 0; k < data.claims.length; k++) {
      if (data.claims[k].weekKey === weekKey) {
        claim = data.claims[k];
        break;
      }
    }

    return {
      monday: monday,
      saturday: saturday,
      weekKey: weekKey,
      weekLabel: formatSlashDate(monday) + ' - ' + formatSlashDate(saturday),
      weekDays: weekDays,
      checkedCount: checkedCount,
      isFullAttendance: checkedCount === 6,
      claim: claim
    };
  }

  function computeCycleSummary() {
    var data = getActiveData();
    var today = getEffectiveToday();
    var todayKey = formatDateKey(today);
    var dayOfWeek = today.getDay(); // 0=周日, 6=周六
    var monday = getMondayOfCycle(today);
    var baseWeek = buildWeekSummary(data, monday);

    var isSunday = dayOfWeek === 0;
    var isSaturday = dayOfWeek === 6;
    var isTodayChecked = !isSunday && Boolean(data.checkIns[todayKey]);

    // 检查今天之前（周一到昨天）是否已有缺卡，用于在工作日给出明确预期
    var missedEarlierCount = 0;
    var todayCycleIndex = isSunday ? 6 : dayOfWeek - 1;
    for (var j = 0; j < Math.min(todayCycleIndex, 6); j++) {
      if (!data.checkIns[baseWeek.weekDays[j].key]) {
        missedEarlierCount += 1;
      }
    }

    var canSelectGift = isSaturday && baseWeek.isFullAttendance && !baseWeek.claim;

    return {
      data: data,
      today: today,
      todayKey: todayKey,
      dayOfWeek: dayOfWeek,
      monday: baseWeek.monday,
      saturday: baseWeek.saturday,
      weekKey: baseWeek.weekKey,
      weekLabel: baseWeek.weekLabel,
      weekDays: baseWeek.weekDays,
      checkedCount: baseWeek.checkedCount,
      isSunday: isSunday,
      isSaturday: isSaturday,
      isTodayChecked: isTodayChecked,
      isFullAttendance: baseWeek.isFullAttendance,
      missedEarlierCount: missedEarlierCount,
      currentClaim: baseWeek.claim,
      canSelectGift: canSelectGift
    };
  }

  function countTotalFullWeeks(data) {
    var weekCounts = {};
    var keys = Object.keys(data.checkIns);
    for (var i = 0; i < keys.length; i++) {
      var parts = keys[i].split('-');
      if (parts.length !== 3) continue;
      var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isNaN(d.getTime()) || d.getDay() === 0) continue;
      var wk = formatDateKey(getMondayOfCycle(d));
      weekCounts[wk] = (weekCounts[wk] || 0) + 1;
    }
    var full = 0;
    var wKeys = Object.keys(weekCounts);
    for (var j = 0; j < wKeys.length; j++) {
      if (weekCounts[wKeys[j]] >= 6) full += 1;
    }
    return full;
  }

  /* ---------------- 渲染 ---------------- */

  function renderAll() {
    var summary = computeCycleSummary();
    renderDemoBanner();
    renderHero(summary);
    renderWeekGrid(summary);
    renderGifts(summary);
    renderHistory(summary);
  }

  function renderDemoBanner() {
    if (state.demoMode) {
      els.demoBanner.classList.remove('hidden');
      els.demoGridTip.classList.remove('hidden');
      els.demoWeekdaySelect.value = String(state.demoWeekday);
      els.toggleDemoBtn.textContent = '退出演示模式';
    } else {
      els.demoBanner.classList.add('hidden');
      els.demoGridTip.classList.add('hidden');
      els.toggleDemoBtn.textContent = '演示周六结算';
    }
  }

  function renderHero(s) {
    els.cyclePill.textContent = '本周周期：' + s.weekLabel;
    els.heroDateHeading.textContent = formatShortDate(s.today) + ' · ' + WEEKDAY_NAMES[s.dayOfWeek];
    els.weekCountNum.textContent = String(s.checkedCount);

    els.undoCheckinBtn.classList.add('hidden');
    els.jumpGiftBtn.classList.add('hidden');
    els.heroSettlementBanner.className = 'settlement-callout hidden';
    els.heroSettlementBanner.textContent = '';

    if (s.missedEarlierCount > 0) {
      els.openMakeupBtn.classList.remove('hidden');
      els.openMakeupBtn.textContent = '🪄 补打卡 (' + s.missedEarlierCount + '天)';
    } else {
      els.openMakeupBtn.classList.add('hidden');
    }

    els.checkinBtn.classList.remove('is-checked');
    els.checkinBtn.disabled = false;

    if (s.isSunday) {
      els.heroStatusDesc.textContent = '今天是快乐周日休息日，不用打卡，好好玩耍和休息，迎接新的一周吧！';
      els.checkinBtn.disabled = true;
      els.checkinBtnIcon.textContent = '🌤️';
      els.checkinBtnText.textContent = '周日休息日';

      els.heroSettlementBanner.classList.remove('hidden');
      if (s.currentClaim) {
        els.heroSettlementBanner.classList.add('is-success');
        els.heroSettlementBanner.textContent = '太棒啦！本周已集满 6 颗星星并领到礼物：' + s.currentClaim.giftIcon + ' ' + s.currentClaim.giftName;
      } else if (s.isFullAttendance) {
        els.heroSettlementBanner.classList.add('is-info');
        els.heroSettlementBanner.textContent = '太厉害啦！本周达成 6/6 满勤小星星，明天周一又会开启新一轮挑战哦！';
      } else {
        els.heroSettlementBanner.classList.add('is-info');
        els.heroSettlementBanner.textContent = '本周已经收集了 ' + s.checkedCount + '/6 颗小星星，明天周一继续冲刺满勤吧！';
      }
      return;
    }

    if (s.isTodayChecked) {
      var timeText = formatTimeHHMM(s.data.checkIns[s.todayKey]);
      els.checkinBtn.classList.add('is-checked');
      els.checkinBtn.disabled = true;
      els.checkinBtnIcon.textContent = '🌟';
      els.checkinBtnText.textContent = timeText ? '今日已打卡 (' + timeText + ')' : '今日已打卡';
      els.undoCheckinBtn.classList.remove('hidden');

      if (s.isSaturday) {
        if (s.currentClaim) {
          els.heroStatusDesc.textContent = '周六礼物拆箱完成！真为你骄傲，明天周日好好休息吧！';
          els.heroSettlementBanner.classList.remove('hidden');
          els.heroSettlementBanner.classList.add('is-success');
          els.heroSettlementBanner.textContent = '🎁 本周已领取礼物：' + s.currentClaim.giftIcon + ' ' + s.currentClaim.giftName;
        } else if (s.isFullAttendance) {
          els.heroStatusDesc.textContent = '哇！周一到周六 6 颗小星星全部集齐啦，快去下方挑选 1 份礼物吧！';
          els.jumpGiftBtn.classList.remove('hidden');
          els.heroSettlementBanner.classList.remove('hidden');
          els.heroSettlementBanner.classList.add('is-gold');
          els.heroSettlementBanner.textContent = '🎁 周六礼物宝箱已打开：快到下方「周六礼物宝箱」选一份最喜欢的礼物！';
        } else {
          els.heroStatusDesc.textContent = '今天（周六）也打卡成功啦！本周一共集到了 ' + s.checkedCount + '/6 颗小星星。';
          els.heroSettlementBanner.classList.remove('hidden');
          els.heroSettlementBanner.classList.add('is-info');
          els.heroSettlementBanner.textContent = '本周还差 ' + (6 - s.checkedCount) + ' 颗星星就满勤啦，下周一重新出发，加油哦！';
        }
      } else {
        var remainingToSat = 6 - s.dayOfWeek;
        if (s.missedEarlierCount === 0) {
          els.heroStatusDesc.textContent = '真棒！今天的小星星到手啦，再坚持 ' + remainingToSat + ' 天到周六就能打开礼物宝箱！';
        } else {
          els.heroStatusDesc.textContent = '今天打卡成功啦！虽然本周前面少了 ' + s.missedEarlierCount + ' 颗星星，每天坚持也很棒哦！';
        }
      }
    } else {
      els.checkinBtnIcon.textContent = '⭐';
      els.checkinBtnText.textContent = '今日打卡';

      if (s.isSaturday) {
        if (s.missedEarlierCount === 0) {
          els.heroStatusDesc.textContent = '今天是周六开宝箱日！周一到周五都全勤啦，点一下打卡就能选礼物！';
          els.heroSettlementBanner.classList.remove('hidden');
          els.heroSettlementBanner.classList.add('is-gold');
          els.heroSettlementBanner.textContent = '✨ 就差最后一颗星星啦：点击「今日打卡」马上解锁周六选礼物！';
        } else {
          els.heroStatusDesc.textContent = '今天是周六哦（本周少了 ' + s.missedEarlierCount + ' 颗星星，暂时开不了宝箱，不过今天也可以继续打卡集星！）。';
        }
      } else {
        if (s.missedEarlierCount === 0) {
          els.heroStatusDesc.textContent = '今天还没打卡哦，点一下就能收获今天的小星星！';
        } else {
          els.heroStatusDesc.textContent = '今天还没打卡哦，点一下就能收获今天的小星星（本周已漏掉 ' + s.missedEarlierCount + ' 天）。';
        }
      }
    }
  }

  function renderWeekOverviewStrip(s) {
    var offset = state.viewWeekOffset;
    var windowEnd = offset > 0 ? offset : (offset < -3 ? offset + 3 : 0);
    els.weekOverviewStrip.innerHTML = '';

    var selectedCard = null;
    for (var w = windowEnd - 3; w <= windowEnd; w++) {
      (function (weekOffset) {
        var weekMonday = addDays(s.monday, weekOffset * 7);
        var weekInfo = buildWeekSummary(s.data, weekMonday);
        var isSettled = weekInfo.isFullAttendance && Boolean(weekInfo.claim);

        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'week-mini-card';
        card.setAttribute('role', 'listitem');
        if (weekOffset === state.viewWeekOffset) {
          card.classList.add('is-selected');
          selectedCard = card;
        }
        if (isSettled) card.classList.add('is-settled');

        var head = document.createElement('div');
        head.className = 'week-mini-head';

        var tag = document.createElement('span');
        tag.className = 'week-mini-tag';
        tag.textContent = formatWeekOffsetTag(weekOffset);

        var range = document.createElement('span');
        range.className = 'week-mini-range';
        range.textContent = weekInfo.weekLabel;

        head.appendChild(tag);
        head.appendChild(range);

        var dots = document.createElement('div');
        dots.className = 'week-mini-dots';
        for (var i = 0; i < 6; i++) {
          var dayObj = weekInfo.weekDays[i];
          var dot = document.createElement('span');
          dot.className = 'week-mini-dot';

          var isChecked = Boolean(s.data.checkIns[dayObj.key]);
          var isPast = dayObj.date.getTime() < s.today.getTime();
          if (i === 5 && isChecked && isSettled) {
            dot.classList.add('is-checked', 'is-settled');
            dot.textContent = '🎁';
          } else if (isChecked) {
            dot.classList.add('is-checked');
            dot.textContent = '★';
          } else if (isPast) {
            dot.classList.add('is-missed');
            dot.textContent = '✕';
          } else {
            dot.textContent = '·';
          }
          dots.appendChild(dot);
        }

        var foot = document.createElement('div');
        foot.className = 'week-mini-foot';
        if (isSettled) {
          foot.textContent = '6/6 满勤 · ' + (weekInfo.claim.giftIcon || '🎁') + ' 已领礼物';
        } else if (weekInfo.isFullAttendance) {
          foot.textContent = '6/6 满勤达成 🌟';
        } else if (weekOffset > 0) {
          foot.textContent = '未来周预告';
        } else {
          foot.textContent = '已集 ' + weekInfo.checkedCount + '/6 颗星星';
        }

        card.appendChild(head);
        card.appendChild(dots);
        card.appendChild(foot);
        card.addEventListener('click', function () {
          state.viewWeekOffset = weekOffset;
          renderWeekGrid(computeCycleSummary());
        });

        els.weekOverviewStrip.appendChild(card);
      })(w);
    }

    if (selectedCard && els.weekOverviewStrip.scrollWidth > els.weekOverviewStrip.clientWidth) {
      var targetScrollLeft = selectedCard.offsetLeft - els.weekOverviewStrip.clientWidth + selectedCard.offsetWidth;
      els.weekOverviewStrip.scrollLeft = Math.max(0, targetScrollLeft);
    }
  }

  function renderWeekGrid(s) {
    var viewedMonday = addDays(s.monday, state.viewWeekOffset * 7);
    var view = state.viewWeekOffset === 0 ? {
      monday: s.monday,
      saturday: s.saturday,
      weekKey: s.weekKey,
      weekLabel: s.weekLabel,
      weekDays: s.weekDays,
      checkedCount: s.checkedCount,
      isFullAttendance: s.isFullAttendance,
      claim: s.currentClaim
    } : buildWeekSummary(s.data, viewedMonday);

    var percent = Math.round((view.checkedCount / 6) * 100);
    var offsetTag = formatWeekOffsetTag(state.viewWeekOffset);
    els.weekRangeSubtitle.textContent = offsetTag + '（' + view.weekLabel + '）· 周一至周六共 6 颗小星星，周日快乐休息';
    els.weekProgressFill.style.width = percent + '%';
    els.weekProgressLabel.textContent = percent + '%';

    els.weekNavLabel.textContent = offsetTag + ' · ' + view.weekLabel;
    if (state.viewWeekOffset === 0) {
      els.weekTodayBtn.classList.add('hidden');
    } else {
      els.weekTodayBtn.classList.remove('hidden');
    }

    var isSettledWeek = view.isFullAttendance && Boolean(view.claim);
    els.weekSummaryPill.className = 'week-summary-pill';
    if (isSettledWeek) {
      els.weekSummaryPill.classList.add('is-settled');
      els.weekSummaryPill.textContent = '🎁 已领礼物：' + view.claim.giftName;
    } else if (view.isFullAttendance) {
      els.weekSummaryPill.classList.add('is-full');
      els.weekSummaryPill.textContent = '🌟 本周 6/6 满勤达成';
    } else if (state.viewWeekOffset > 0) {
      els.weekSummaryPill.classList.add('is-future');
      els.weekSummaryPill.textContent = '🚀 未来周 · 准备好天天集星吧';
    } else if (state.viewWeekOffset < 0) {
      els.weekSummaryPill.textContent = '📋 历史周 · 收集了 ' + view.checkedCount + '/6 颗星星';
    } else {
      els.weekSummaryPill.textContent = '⭐ 本周已集 ' + view.checkedCount + '/6 颗星星';
    }

    renderWeekOverviewStrip(s);

    els.weekDaysGrid.innerHTML = '';

    view.weekDays.forEach(function (dayObj) {
      var tile = document.createElement('div');
      tile.className = 'day-tile';
      tile.setAttribute('role', 'listitem');

      var isChecked = !dayObj.isRest && Boolean(s.data.checkIns[dayObj.key]);
      var isToday = dayObj.key === s.todayKey;
      var isPast = dayObj.date.getTime() < s.today.getTime();
      var isSaturdaySettled = dayObj.index === 5 && isChecked && view.isFullAttendance && Boolean(view.claim);

      if (isToday) tile.classList.add('is-today');

      var statusSymbol = '·';
      var statusLabel = '待打卡';

      if (dayObj.isRest) {
        tile.classList.add('is-rest');
        statusSymbol = '🌤️';
        statusLabel = '休息日';
      } else if (isSaturdaySettled) {
        tile.classList.add('is-checked', 'is-settled');
        statusSymbol = '🎁';
        statusLabel = '已领礼物';
      } else if (isChecked) {
        tile.classList.add('is-checked');
        statusSymbol = '⭐';
        statusLabel = '已打卡';
      } else if (isPast) {
        tile.classList.add('is-missed');
        statusSymbol = '✕';
        statusLabel = state.demoMode ? '未打卡' : '点此补卡';
      } else if (isToday) {
        statusSymbol = '🎯';
        statusLabel = '今日待打';
      }

      if (state.demoMode && !dayObj.isRest) {
        tile.classList.add('is-clickable');
        tile.title = '演示模式：点击切换 ' + dayObj.weekdayLabel + ' 打卡状态';
        tile.addEventListener('click', function () {
          toggleDemoDayCheckin(dayObj.key);
        });
      } else if (!state.demoMode && !dayObj.isRest && !isChecked && isPast) {
        tile.classList.add('is-clickable');
        tile.title = '点击为 ' + dayObj.shortLabel + '（' + dayObj.weekdayLabel + '）补打卡';
        tile.addEventListener('click', function () {
          openMakeupModal(dayObj.key);
        });
      }

      var nameEl = document.createElement('span');
      nameEl.className = 'day-name';
      nameEl.textContent = isToday ? dayObj.weekdayLabel + ' · 今天' : dayObj.weekdayLabel;

      var dateEl = document.createElement('span');
      dateEl.className = 'day-date';
      dateEl.textContent = dayObj.shortLabel;

      var iconEl = document.createElement('div');
      iconEl.className = 'day-status-icon';
      iconEl.textContent = statusSymbol;

      var labelEl = document.createElement('span');
      labelEl.className = 'day-status-text';
      labelEl.textContent = statusLabel;

      tile.appendChild(nameEl);
      tile.appendChild(dateEl);
      tile.appendChild(iconEl);
      tile.appendChild(labelEl);
      els.weekDaysGrid.appendChild(tile);
    });
  }

  function renderGifts(s) {
    els.giftGrid.innerHTML = '';

    if (s.canSelectGift) {
      els.giftSection.classList.add('is-unlocked');
      els.giftSectionSub.textContent = '🎉 6 颗小星星集齐啦！快挑 1 份喜欢的礼物作为周六奖励吧：';
    } else if (s.currentClaim) {
      els.giftSection.classList.remove('is-unlocked');
      els.giftSectionSub.textContent = '本周礼物已经选好啦（' + s.currentClaim.giftIcon + ' ' + s.currentClaim.giftName + '），下周一再来集星星！';
    } else if (s.isSaturday && !s.isFullAttendance) {
      els.giftSection.classList.remove('is-unlocked');
      els.giftSectionSub.textContent = s.missedEarlierCount === 0
        ? '集齐今天这颗小星星，马上就能从宝箱里任选 1 份礼物！'
        : '本周还没有集齐 6 颗小星星，宝箱先锁住啦，下周一定可以的！';
    } else {
      els.giftSection.classList.remove('is-unlocked');
      els.giftSectionSub.textContent = '周一至周六每天集一颗小星星，周六就能从宝箱里自选 1 份礼物。';
    }

    s.data.gifts.forEach(function (gift) {
      var item = document.createElement('article');
      item.className = 'gift-item';

      var isChosenThisWeek = s.currentClaim && s.currentClaim.giftId === gift.id;
      if (s.canSelectGift) item.classList.add('is-selectable');
      if (isChosenThisWeek) item.classList.add('is-chosen');

      var head = document.createElement('div');
      head.className = 'gift-item-head';

      var icon = document.createElement('div');
      icon.className = 'gift-icon';
      icon.textContent = gift.icon || '🎁';

      var info = document.createElement('div');
      var title = document.createElement('h4');
      title.className = 'gift-name';
      title.textContent = gift.name;

      var desc = document.createElement('p');
      desc.className = 'gift-desc';
      desc.textContent = gift.description || '给自己的周末小奖励';

      info.appendChild(title);
      info.appendChild(desc);
      head.appendChild(icon);
      head.appendChild(info);

      var footer = document.createElement('div');
      footer.className = 'gift-footer';

      if (isChosenThisWeek) {
        var badge = document.createElement('span');
        badge.className = 'history-tag';
        badge.textContent = '本周已选择';
        footer.appendChild(badge);
      } else if (s.canSelectGift) {
        var chooseBtn = document.createElement('button');
        chooseBtn.type = 'button';
        chooseBtn.className = 'btn btn-sm btn-gold';
        chooseBtn.textContent = '选择这件礼物';
        chooseBtn.addEventListener('click', function () {
          openCelebrateModal(gift);
        });
        footer.appendChild(chooseBtn);
      } else {
        var hint = document.createElement('span');
        hint.className = 'gift-lock-hint';
        hint.textContent = s.currentClaim ? '本周已领过其他礼物' : '周六满勤后解锁';
        footer.appendChild(hint);
      }

      item.appendChild(head);
      item.appendChild(footer);
      els.giftGrid.appendChild(item);
    });
  }

  function renderHistory(s) {
    var totalDays = Object.keys(s.data.checkIns).length;
    var fullWeeks = countTotalFullWeeks(s.data);
    var claims = s.data.claims.slice().sort(function (a, b) {
      return (b.claimedAt || '').localeCompare(a.claimedAt || '');
    });

    els.statTotalDays.textContent = String(totalDays);
    els.statFullWeeks.textContent = String(fullWeeks);
    els.statGiftsClaimed.textContent = String(claims.length);

    els.historyList.innerHTML = '';
    if (claims.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.textContent = '🌟 还没有领取过礼物哦，集齐第一个周一至周六 6 颗小星星就能点亮你的第一份奖励！';
      els.historyList.appendChild(empty);
      return;
    }

    claims.forEach(function (claim) {
      var row = document.createElement('div');
      row.className = 'history-row';

      var left = document.createElement('div');
      left.className = 'history-left';

      var icon = document.createElement('span');
      icon.className = 'history-icon';
      icon.textContent = claim.giftIcon || '🎁';

      var textBox = document.createElement('div');
      var nameEl = document.createElement('div');
      nameEl.className = 'history-gift-name';
      nameEl.textContent = claim.giftName;

      var metaEl = document.createElement('div');
      metaEl.className = 'history-meta';
      metaEl.textContent = '周期 ' + claim.weekLabel + ' · 领取于 ' + formatDateKey(new Date(claim.claimedAt));

      textBox.appendChild(nameEl);
      textBox.appendChild(metaEl);
      left.appendChild(icon);
      left.appendChild(textBox);

      var tag = document.createElement('span');
      tag.className = 'history-tag';
      tag.textContent = '周六满勤奖励';

      row.appendChild(left);
      row.appendChild(tag);
      els.historyList.appendChild(row);
    });
  }

  /* ---------------- 交互操作 ---------------- */

  function saveCheckInToCloud(dateKey, checkedAt, label) {
    runCloudOp(function () {
      return state.backend.from('check_ins').upsert(
        {
          owner_id: HOME_OWNER_ID,
          date_key: dateKey,
          checked_at: checkedAt
        },
        { onConflict: 'owner_id,date_key' }
      );
    }, label || '保存打卡');
  }

  function handleCheckInToday() {
    var s = computeCycleSummary();
    if (s.isSunday || s.isTodayChecked) return;

    var checkedAt = new Date().toISOString();
    s.data.checkIns[s.todayKey] = checkedAt;
    saveActiveData();

    var after = computeCycleSummary();
    renderAll();

    if (after.canSelectGift) {
      launchConfetti();
    }

    saveCheckInToCloud(s.todayKey, checkedAt, '保存打卡');
  }

  function handleUndoToday() {
    var s = computeCycleSummary();
    if (s.isSunday || !s.isTodayChecked) return;
    var removedClaim = Boolean(s.currentClaim);
    if (removedClaim) {
      var ok = window.confirm('本周六礼物已经领取，撤销今日打卡会同时取消本周已领礼物记录，确认继续吗？');
      if (!ok) return;
      s.data.claims = s.data.claims.filter(function (c) {
        return c.weekKey !== s.weekKey;
      });
    }
    delete s.data.checkIns[s.todayKey];
    saveActiveData();
    renderAll();

    runCloudOp(function () {
      var ownerId = HOME_OWNER_ID;
      var reqs = [
        state.backend.from('check_ins').delete().eq('owner_id', ownerId).eq('date_key', s.todayKey)
      ];
      if (removedClaim) {
        reqs.push(
          state.backend.from('claims').delete().eq('owner_id', ownerId).eq('week_key', s.weekKey)
        );
      }
      return Promise.all(reqs).then(function (results) {
        for (var i = 0; i < results.length; i++) {
          if (results[i] && results[i].error) return results[i];
        }
        return { error: null };
      });
    }, '撤销打卡');
  }

  /* ---------------- 礼物管理弹窗 ---------------- */

  function openGiftModal() {
    resetGiftForm();
    renderManageGiftList();
    els.giftModal.classList.remove('hidden');
  }

  function closeGiftModal() {
    els.giftModal.classList.add('hidden');
    resetGiftForm();
  }

  function resetGiftForm() {
    els.giftEditId.value = '';
    els.giftIconInput.value = '🎁';
    els.giftNameInput.value = '';
    els.giftDescInput.value = '';
    els.giftFormSubmit.textContent = '添加到礼物池';
    els.giftFormCancel.classList.add('hidden');
  }

  function renderManageGiftList() {
    var data = getActiveData();
    els.manageGiftList.innerHTML = '';

    data.gifts.forEach(function (gift) {
      var li = document.createElement('li');
      li.className = 'manage-gift-item';

      var info = document.createElement('div');
      info.className = 'manage-gift-info';

      var iconSpan = document.createElement('span');
      iconSpan.textContent = gift.icon || '🎁';
      iconSpan.style.fontSize = '20px';

      var textDiv = document.createElement('div');
      textDiv.className = 'manage-gift-text';

      var titleDiv = document.createElement('div');
      titleDiv.className = 'manage-gift-title';
      titleDiv.textContent = gift.name;

      var descDiv = document.createElement('div');
      descDiv.className = 'manage-gift-desc';
      descDiv.textContent = gift.description || '无备注';

      textDiv.appendChild(titleDiv);
      textDiv.appendChild(descDiv);
      info.appendChild(iconSpan);
      info.appendChild(textDiv);

      var actions = document.createElement('div');
      actions.className = 'manage-gift-actions';

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-sm btn-secondary';
      editBtn.textContent = '编辑';
      editBtn.addEventListener('click', function () {
        els.giftEditId.value = gift.id;
        els.giftIconInput.value = gift.icon || '🎁';
        els.giftNameInput.value = gift.name;
        els.giftDescInput.value = gift.description || '';
        els.giftFormSubmit.textContent = '保存修改';
        els.giftFormCancel.classList.remove('hidden');
        els.giftNameInput.focus();
      });

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-ghost';
      delBtn.textContent = '删除';
      delBtn.disabled = data.gifts.length <= 1;
      delBtn.addEventListener('click', function () {
        if (data.gifts.length <= 1) return;
        data.gifts = data.gifts.filter(function (g) {
          return g.id !== gift.id;
        });
        saveActiveData();
        renderManageGiftList();
        renderAll();

        runCloudOp(function () {
          return state.backend.from('gifts').delete().eq('owner_id', HOME_OWNER_ID).eq('id', gift.id);
        }, '删除礼物');
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      li.appendChild(info);
      li.appendChild(actions);
      els.manageGiftList.appendChild(li);
    });
  }

  function handleGiftFormSubmit(e) {
    e.preventDefault();
    var icon = (els.giftIconInput.value || '').trim() || '🎁';
    var name = (els.giftNameInput.value || '').trim();
    var desc = (els.giftDescInput.value || '').trim();
    if (!name) return;

    var data = getActiveData();
    var editId = els.giftEditId.value;

    var targetGift = null;
    var sortOrder = data.gifts.length;

    if (editId) {
      for (var i = 0; i < data.gifts.length; i++) {
        if (data.gifts[i].id === editId) {
          data.gifts[i].icon = icon;
          data.gifts[i].name = name;
          data.gifts[i].description = desc;
          targetGift = data.gifts[i];
          sortOrder = i;
          break;
        }
      }
    } else {
      targetGift = {
        id: 'gift_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        icon: icon,
        name: name,
        description: desc
      };
      data.gifts.push(targetGift);
    }

    saveActiveData();
    resetGiftForm();
    renderManageGiftList();
    renderAll();

    if (targetGift) {
      runCloudOp(function () {
        return state.backend.from('gifts').upsert(
          {
            owner_id: HOME_OWNER_ID,
            id: targetGift.id,
            icon: targetGift.icon,
            name: targetGift.name,
            description: targetGift.description,
            sort_order: sortOrder
          },
          { onConflict: 'owner_id,id' }
        );
      }, '保存礼物');
    }
  }

  function handleRestoreDefaultGifts() {
    var data = getActiveData();
    data.gifts = cloneDefaults();
    saveActiveData();
    resetGiftForm();
    renderManageGiftList();
    renderAll();

    runCloudOp(function () {
      var ownerId = HOME_OWNER_ID;
      return state.backend.from('gifts').delete().eq('owner_id', ownerId).then(function (delRes) {
        if (delRes && delRes.error) return delRes;
        return state.backend.from('gifts').upsert(
          data.gifts.map(function (g, idx) {
            return {
              owner_id: ownerId,
              id: g.id,
              icon: g.icon,
              name: g.name,
              description: g.description,
              sort_order: idx
            };
          }),
          { onConflict: 'owner_id,id' }
        );
      });
    }, '恢复默认礼物');
  }

  /* ---------------- 补打卡弹窗与逻辑 ---------------- */

  function showMakeupFeedback(text, isError) {
    els.makeupFeedback.textContent = text;
    els.makeupFeedback.className = 'makeup-feedback ' + (isError ? 'is-error' : 'is-success');
  }

  function clearMakeupFeedback() {
    els.makeupFeedback.textContent = '';
    els.makeupFeedback.className = 'makeup-feedback hidden';
  }

  function getMakeupTargetWeek(s) {
    var targetOffset = state.viewWeekOffset > 0 ? 0 : state.viewWeekOffset;
    var monday = addDays(s.monday, targetOffset * 7);
    return {
      offsetTag: formatWeekOffsetTag(targetOffset),
      info: buildWeekSummary(s.data, monday)
    };
  }

  function applyMakeupCheckIn(dateKey) {
    var s = computeCycleSummary();
    var targetDate = parseDateKey(dateKey);
    if (!targetDate) {
      showMakeupFeedback('请选择有效的日期。', true);
      return false;
    }
    if (targetDate.getDay() === 0) {
      showMakeupFeedback('周日是快乐休息日，不需要补打卡哦 🌤️', true);
      return false;
    }
    if (dateKey === s.todayKey) {
      showMakeupFeedback('今天可以直接在主卡片点「今日打卡」哦 ⭐', true);
      return false;
    }
    if (targetDate.getTime() > s.today.getTime()) {
      showMakeupFeedback('未来的日期还没到，不能提前补打卡哦。', true);
      return false;
    }
    if (s.data.checkIns[dateKey]) {
      showMakeupFeedback(formatShortDate(targetDate) + ' 已经打过卡啦 ⭐', true);
      return false;
    }

    var checkedAt = new Date().toISOString();
    s.data.checkIns[dateKey] = checkedAt;
    saveActiveData();

    var after = computeCycleSummary();
    renderAll();
    renderMakeupModalContent();

    var msg = '✅ 已为 ' + formatShortDate(targetDate) + '（' + WEEKDAY_NAMES[targetDate.getDay()] + '）补上一颗小星星！';
    if (after.canSelectGift) {
      msg += ' 🎉 本周满勤达成，周六礼物宝箱已解锁！';
      launchConfetti();
    }
    showMakeupFeedback(msg, false);
    saveCheckInToCloud(dateKey, checkedAt, '补打卡同步');
    return true;
  }

  function renderMakeupModalContent() {
    var s = computeCycleSummary();
    var target = getMakeupTargetWeek(s);
    els.makeupWeekLabel.textContent = target.offsetTag + '（' + target.info.weekLabel + '）可补打卡日期';
    els.makeupWeekList.innerHTML = '';

    var missedDays = [];
    for (var i = 0; i < 6; i++) {
      var dayObj = target.info.weekDays[i];
      if (!s.data.checkIns[dayObj.key] && dayObj.date.getTime() < s.today.getTime()) {
        missedDays.push(dayObj);
      }
    }

    if (missedDays.length === 0) {
      var emptyEl = document.createElement('div');
      emptyEl.className = 'makeup-empty';
      emptyEl.textContent = '🌟 ' + target.offsetTag + '已经全勤或暂无过往漏卡，太棒啦！';
      els.makeupWeekList.appendChild(emptyEl);
      return missedDays;
    }

    missedDays.forEach(function (dayObj) {
      var row = document.createElement('div');
      row.className = 'makeup-day-row';

      var info = document.createElement('div');
      info.className = 'makeup-day-info';

      var badge = document.createElement('span');
      badge.className = 'makeup-day-badge';
      badge.textContent = '✕';

      var textBox = document.createElement('div');
      var title = document.createElement('div');
      title.className = 'makeup-day-title';
      title.textContent = formatShortDate(dayObj.date) + ' · ' + dayObj.weekdayLabel;

      var sub = document.createElement('div');
      sub.className = 'makeup-day-sub';
      sub.textContent = '当天漏记一次小星星';

      textBox.appendChild(title);
      textBox.appendChild(sub);
      info.appendChild(badge);
      info.appendChild(textBox);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-primary';
      btn.textContent = '补一颗 ⭐';
      btn.addEventListener('click', function () {
        applyMakeupCheckIn(dayObj.key);
      });

      row.appendChild(info);
      row.appendChild(btn);
      els.makeupWeekList.appendChild(row);
    });

    return missedDays;
  }

  function openMakeupModal(prefillDateKey) {
    var s = computeCycleSummary();
    clearMakeupFeedback();
    var yesterday = addDays(s.today, -1);
    els.makeupDateInput.max = formatDateKey(yesterday);

    var missedDays = renderMakeupModalContent();
    if (prefillDateKey) {
      els.makeupDateInput.value = prefillDateKey;
    } else if (missedDays.length > 0) {
      els.makeupDateInput.value = missedDays[missedDays.length - 1].key;
    } else {
      var fallbackDate = yesterday.getDay() === 0 ? addDays(yesterday, -1) : yesterday;
      els.makeupDateInput.value = formatDateKey(fallbackDate);
    }

    els.makeupModal.classList.remove('hidden');
  }

  function closeMakeupModal() {
    els.makeupModal.classList.add('hidden');
    clearMakeupFeedback();
  }

  /* ---------------- 领奖确认弹窗 ---------------- */

  function openCelebrateModal(gift) {
    state.pendingGiftId = gift.id;
    els.celebrateEmoji.textContent = gift.icon || '🎁';
    els.celebrateTitle.textContent = '领取「' + gift.name + '」？';
    els.celebrateDesc.textContent = gift.description
      ? gift.description + '（确认后将记录为本周六满勤礼物）'
      : '恭喜你完成本周一至周六 6 天满勤打卡，确认领取这份奖励吗？';
    els.celebrateModal.classList.remove('hidden');
  }

  function closeCelebrateModal() {
    state.pendingGiftId = null;
    els.celebrateModal.classList.add('hidden');
  }

  function confirmClaimGift() {
    var s = computeCycleSummary();
    if (!s.canSelectGift || !state.pendingGiftId) {
      closeCelebrateModal();
      return;
    }

    var chosen = null;
    for (var i = 0; i < s.data.gifts.length; i++) {
      if (s.data.gifts[i].id === state.pendingGiftId) {
        chosen = s.data.gifts[i];
        break;
      }
    }
    if (!chosen) {
      closeCelebrateModal();
      return;
    }

    var claimRecord = {
      weekKey: s.weekKey,
      weekLabel: s.weekLabel,
      giftId: chosen.id,
      giftName: chosen.name,
      giftIcon: chosen.icon || '🎁',
      claimedAt: new Date().toISOString()
    };
    s.data.claims.push(claimRecord);

    saveActiveData();
    closeCelebrateModal();
    renderAll();
    launchConfetti();

    runCloudOp(function () {
      return state.backend.from('claims').upsert(
        {
          owner_id: HOME_OWNER_ID,
          week_key: claimRecord.weekKey,
          week_label: claimRecord.weekLabel,
          gift_id: claimRecord.giftId,
          gift_name: claimRecord.giftName,
          gift_icon: claimRecord.giftIcon,
          claimed_at: claimRecord.claimedAt
        },
        { onConflict: 'owner_id,week_key' }
      );
    }, '记录周六礼物');
  }

  /* ---------------- 演示模式（不污染真实数据） ---------------- */

  function createDemoStoreFromReal() {
    var realToday = cloneStartOfDay(new Date());
    var monday = getMondayOfCycle(realToday);
    var demoCheckIns = {};
    // 默认预填周一到周五已打卡，方便直接体验周六“最后一步”打卡 & 选礼物
    for (var i = 0; i < 5; i++) {
      demoCheckIns[formatDateKey(addDays(monday, i))] = new Date().toISOString();
    }
    return {
      checkIns: demoCheckIns,
      gifts: state.realData.gifts.map(function (g) {
        return { id: g.id, icon: g.icon, name: g.name, description: g.description };
      }),
      claims: []
    };
  }

  function enterDemoMode() {
    state.demoMode = true;
    state.demoWeekday = 6;
    state.viewWeekOffset = 0;
    state.demoData = createDemoStoreFromReal();
    renderAll();
  }

  function exitDemoMode() {
    state.demoMode = false;
    state.demoData = null;
    state.viewWeekOffset = 0;
    renderAll();
  }

  function fillDemoFullWeekSaturday() {
    if (!state.demoMode) enterDemoMode();
    state.demoWeekday = 6;
    state.viewWeekOffset = 0;
    var realMonday = getMondayOfCycle(cloneStartOfDay(new Date()));
    var weekKey = formatDateKey(realMonday);
    for (var i = 0; i < 6; i++) {
      state.demoData.checkIns[formatDateKey(addDays(realMonday, i))] = new Date().toISOString();
    }
    state.demoData.claims = state.demoData.claims.filter(function (c) {
      return c.weekKey !== weekKey;
    });
    renderAll();
    launchConfetti();
  }

  function toggleDemoDayCheckin(dateKey) {
    if (!state.demoMode || !state.demoData) return;
    if (state.demoData.checkIns[dateKey]) {
      delete state.demoData.checkIns[dateKey];
      var s = computeCycleSummary();
      if (!s.isFullAttendance) {
        state.demoData.claims = state.demoData.claims.filter(function (c) {
          return c.weekKey !== s.weekKey;
        });
      }
    } else {
      state.demoData.checkIns[dateKey] = new Date().toISOString();
    }
    renderAll();
  }

  /* ---------------- 礼花动效 ---------------- */

  function launchConfetti() {
    var canvas = els.confettiCanvas;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    var colors = ['#ff6b57', '#ffb732', '#22b573', '#4aa8ff', '#ff7eb6', '#a78bfa'];
    var pieces = [];
    for (var i = 0; i < 75; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length]
      });
    }

    var startTime = performance.now();
    function frame(now) {
      var elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var active = false;

      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vRot;

        if (p.y < canvas.height + 30) {
          active = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (active && elapsed < 2600) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    requestAnimationFrame(frame);
  }

  /* ---------------- 事件绑定 ---------------- */

  els.checkinBtn.addEventListener('click', handleCheckInToday);
  els.undoCheckinBtn.addEventListener('click', handleUndoToday);

  els.jumpGiftBtn.addEventListener('click', function () {
    els.giftSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.toggleDemoBtn.addEventListener('click', function () {
    if (state.demoMode) {
      exitDemoMode();
    } else {
      enterDemoMode();
    }
  });

  els.demoExitBtn.addEventListener('click', exitDemoMode);
  els.demoFillWeekBtn.addEventListener('click', fillDemoFullWeekSaturday);
  els.demoWeekdaySelect.addEventListener('change', function (e) {
    state.demoWeekday = Number(e.target.value);
    renderAll();
  });

  els.weekPrevBtn.addEventListener('click', function () {
    state.viewWeekOffset -= 1;
    renderWeekGrid(computeCycleSummary());
  });
  els.weekNextBtn.addEventListener('click', function () {
    state.viewWeekOffset += 1;
    renderWeekGrid(computeCycleSummary());
  });
  els.weekTodayBtn.addEventListener('click', function () {
    state.viewWeekOffset = 0;
    renderWeekGrid(computeCycleSummary());
  });

  els.openGiftManagerBtn.addEventListener('click', openGiftModal);
  els.addGiftInlineBtn.addEventListener('click', openGiftModal);
  els.closeGiftModalBtn.addEventListener('click', closeGiftModal);
  els.giftFormCancel.addEventListener('click', resetGiftForm);
  els.giftForm.addEventListener('submit', handleGiftFormSubmit);
  els.restoreDefaultGiftsBtn.addEventListener('click', handleRestoreDefaultGifts);

  els.giftModal.addEventListener('click', function (e) {
    if (e.target === els.giftModal) closeGiftModal();
  });

  els.celebrateConfirmBtn.addEventListener('click', confirmClaimGift);
  els.celebrateCloseBtn.addEventListener('click', closeCelebrateModal);
  els.celebrateModal.addEventListener('click', function (e) {
    if (e.target === els.celebrateModal) closeCelebrateModal();
  });

  els.openMakeupBtn.addEventListener('click', function () {
    openMakeupModal();
  });
  els.weekMakeupBtn.addEventListener('click', function () {
    openMakeupModal();
  });
  els.closeMakeupModalBtn.addEventListener('click', closeMakeupModal);
  els.makeupModal.addEventListener('click', function (e) {
    if (e.target === els.makeupModal) closeMakeupModal();
  });
  els.makeupDateForm.addEventListener('submit', function (e) {
    e.preventDefault();
    applyMakeupCheckIn(els.makeupDateInput.value);
  });

  els.resetAllBtn.addEventListener('click', function () {
    var msg = state.demoMode
      ? '确认重置当前演示模式的临时数据吗？'
      : (isCloudEnabled()
        ? '确认清空云端与本地的所有打卡记录和礼物记录吗？此操作不可恢复。'
        : '确认清空所有本地打卡记录和礼物记录吗？此操作不可恢复。');
    if (!window.confirm(msg)) return;
    if (state.demoMode) {
      state.demoData = createDemoStoreFromReal();
    } else {
      state.realData = createEmptyStore();
      saveActiveData();
      runCloudOp(function () {
        var ownerId = HOME_OWNER_ID;
        return Promise.all([
          state.backend.from('check_ins').delete().eq('owner_id', ownerId),
          state.backend.from('claims').delete().eq('owner_id', ownerId),
          state.backend.from('gifts').delete().eq('owner_id', ownerId)
        ]).then(function (results) {
          for (var i = 0; i < results.length; i++) {
            if (results[i] && results[i].error) return results[i];
          }
          return state.backend.from('gifts').upsert(
            state.realData.gifts.map(function (g, idx) {
              return {
                owner_id: ownerId,
                id: g.id,
                icon: g.icon,
                name: g.name,
                description: g.description,
                sort_order: idx
              };
            }),
            { onConflict: 'owner_id,id' }
          );
        });
      }, '清空云端数据');
    }
    renderAll();
  });

  els.cloudSyncNowBtn.addEventListener('click', function () {
    syncFromCloud({ migrateLocalIfCloudEmpty: false });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeGiftModal();
      closeCelebrateModal();
      closeMakeupModal();
    }
  });

  // 初始渲染并连接云同步
  renderAll();
  initCloudClient();
})();
