// Presentation only: a composer-anchored picker portaled to document.body so the composer's
// scroll container cannot clip its tabs. All filtering, state transitions, and insertion checks
// live in catalog.js / controller.
import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { MenuSurface, useAnchoredMaxHeight } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { PAGE_SIZE, visibleWindow, filterRows, filterNamed, splitFileSections, sessionTitleMap } from '../shared/catalog.js';
import { buildSessionGroups, windowSessionGroups } from '../shared/session-groups.js';
import { PICKER_TARGET_HEIGHT, pickerAnchorFrame } from './picker-geometry.js';

const h = React.createElement;
const TABS = [['file', '文件', 'Files'], ['session', '对话', 'Conversations'], ['plugin', '插件', 'Plugins']];

function relativeTime(ts, now, en) {
  if (!Number.isFinite(ts)) return '';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return en ? 'just now' : '刚刚';
  if (s < 3600) return en ? `${Math.round(s / 60)}m ago` : `${Math.round(s / 60)} 分钟前`;
  if (s < 86400) return en ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 3600)} 小时前`;
  if (s < 86400 * 30) return en ? `${Math.round(s / 86400)}d ago` : `${Math.round(s / 86400)} 天前`;
  return new Date(ts).toLocaleDateString(en ? 'en-US' : 'zh-CN');
}

function FileGlyph({ kind }) {
  const color = kind === 'code' ? 'var(--dsw-alias-state-info-primary, var(--dsw-alias-brand-primary))' : kind === 'doc' ? 'var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary))' : kind === 'config' ? 'var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary))' : 'var(--dsw-alias-label-tertiary)';
  return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M4 1.8h5l3 3v9.4H4z', stroke: color, strokeWidth: 1.25, strokeLinejoin: 'round' }),
    h('path', { d: 'M9 1.8v3h3', stroke: color, strokeWidth: 1.25, strokeLinejoin: 'round' }),
    kind === 'doc' ? h('path', { d: 'M5.7 8h4.6M5.7 10h4.6M5.7 12h3', stroke: color, strokeWidth: 1.1, strokeLinecap: 'round' }) : null,
    kind === 'config' ? h('path', { d: 'M6 8h4M6 10h4M8 7v5', stroke: color, strokeWidth: 1.1, strokeLinecap: 'round' }) : null,
    kind === 'code' ? h('path', { d: 'M6.2 8 4.8 9.5 6.2 11M9.8 8 11.2 9.5 9.8 11', stroke: color, strokeWidth: 1.1, strokeLinecap: 'round' }) : null);
}
function ChatGlyph() {
  return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M2.5 3.2h11v7.6H7.2L4 13.3v-2.5H2.5z', stroke: 'var(--dsw-alias-menu-icon)', strokeWidth: 1.2, strokeLinejoin: 'round' }));
}
function PluginGlyph({ icon }) {
  if (icon) return h('img', { src: icon, width: 18, height: 18, alt: '', style: { display: 'block', borderRadius: 4 } });
  return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
    h('rect', { x: 2.3, y: 2.3, width: 5, height: 5, rx: 1.1, stroke: 'var(--dsw-alias-menu-icon)', strokeWidth: 1.2 }),
    h('rect', { x: 8.7, y: 8.7, width: 5, height: 5, rx: 1.1, stroke: 'var(--dsw-alias-menu-icon)', strokeWidth: 1.2 }),
    h('path', { d: 'M8.7 4.2h2a2 2 0 0 1 2 2v2.5M4.8 8.7v2a2 2 0 0 0 2 2h1.9', stroke: 'var(--dsw-alias-menu-icon)', strokeWidth: 1.1, strokeLinecap: 'round' }));
}

/**
 * One renderer for both inline and launcher use. The class names in Picker.css are scoped by the
 * data attribute on the shell; no document-wide selectors or foreign plugin styles are involved.
 * @param {any} props
 */
export function Picker(props) {
  const { sessionId, t, controller, setOpen } = props;
  const en = controller.english === true;
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const open = Boolean(state?.open && state?.sessionId === sessionId);
  const [anchor, setAnchor] = useState(null);
  const [sessionLimit, setSessionLimit] = useState(PAGE_SIZE);
  const rootRef = useRef(null);
  const anchorRef = useRef(null);
  const listRef = useRef(null);
  const activeRef = useRef(null);
  const activeScrollKey = useRef(null);
  const label = en ? 'Output reference picker' : '产出引用选择器';
  const anchorKey = anchor ? `${anchor.left}:${anchor.width}:${anchor.bottom}` : null;
  const maxHeight = useAnchoredMaxHeight(rootRef, PICKER_TARGET_HEIGHT, anchorKey);
  const height = Math.min(PICKER_TARGET_HEIGHT, maxHeight);

  // Keep the native composer focused; pointer presses on menu controls never steal it.
  const keep = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
  const focusComposer = () => { setTimeout(() => controller.focusComposer?.(sessionId), 0); };

  useLayoutEffect(() => {
    if (!open) { setAnchor(null); return undefined; }
    const measure = () => {
      const card = anchorRef.current?.closest('[data-composer-card]');
      if (!card) return;
      const next = pickerAnchorFrame(card.getBoundingClientRect(), window.innerHeight);
      setAnchor(prev => prev && prev.left === next.left && prev.width === next.width && prev.bottom === next.bottom ? prev : next);
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    let observer;
    const card = anchorRef.current?.closest('[data-composer-card]');
    if (card && typeof ResizeObserver === 'function') { observer = new ResizeObserver(measure); observer.observe(card); }
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); observer?.disconnect(); };
  }, [open, sessionId]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (ev) => { if (!rootRef.current?.contains(ev.target) && !ev.target?.closest?.('[data-dsh-output-picker]')) controller.dismissGui?.(); };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);
  useEffect(() => { setSessionLimit(PAGE_SIZE); }, [open, sessionId, state?.tab, state?.query]);
  useEffect(() => {
    if (!open || state?.tab !== 'session') return;
    setSessionLimit(limit => Math.max(limit, Math.ceil((Math.max(0, state.active) + 1) / PAGE_SIZE) * PAGE_SIZE));
  }, [open, state?.tab, state?.active, state?.query]);
  useEffect(() => {
    const key = `${sessionId}:${state?.tab}:${state?.active}:${state?.query}:${state?.fileType}`;
    if (activeScrollKey.current === key || !activeRef.current) return;
    activeScrollKey.current = key;
    activeRef.current.scrollIntoView({ block: 'nearest' });
  }, [sessionId, state?.active, state?.tab, state?.fileType, state?.query, sessionLimit]);

  if (!open || !state) return null;
  const { tab, query } = state;
  const data = controller.dataFor(sessionId);
  const sessionTitles = sessionTitleMap(data.sessions);
  const sections = data.files ? splitFileSections(data.files, data.scope) : { session: [], workspace: [] };
  const currentStatus = data.currentStatus ?? (Array.isArray(data.files) ? 'ready' : 'idle');
  const workspaceStatus = data.workspaceStatus ?? (Array.isArray(data.files) ? 'ready' : 'idle');
  const sessionsStatus = data.sessionsStatus ?? (Array.isArray(data.sessions) ? 'ready' : 'idle');
  const pluginsStatus = data.pluginsStatus ?? (Array.isArray(data.plugins) ? 'ready' : 'idle');
  const fileLoading = currentStatus === 'loading' || currentStatus === 'idle' || workspaceStatus === 'loading' || workspaceStatus === 'idle';
  // The file page has no sub-filter toolbar on screen. Its visible rows are the unfiltered catalogue
  // restricted to the literal @query, exactly as controller.rowsFor() computes them.
  const sessionRows = filterRows(sections.session, query, 'all');
  const workspaceRows = filterRows(sections.workspace, query, 'all');
  const sessionView = buildSessionGroups(data.sessions ?? [], {
    scope: data.scope,
    workspaces: data.workspaces ?? [],
    query,
    english: en,
  });
  const conversations = sessionView.rows;
  const plugins = filterNamed(data.plugins, query, ['name', 'description']);
  const counts = { file: sessionRows.length + workspaceRows.length, session: conversations.length, plugin: plugins.length };
  const currentRows = tab === 'file' ? [...sessionRows, ...workspaceRows] : tab === 'session' ? conversations : plugins;
  // Loading must not leave a stale prior query pickable. The controller's resolved rows are the single source of truth.
  const active = counts[tab] > 0 ? Math.min(state.active, counts[tab] - 1) : -1;
  const pageStart = Math.floor(Math.max(0, active) / PAGE_SIZE) * PAGE_SIZE;
  const view = tab === 'session' ? { rows: [], offset: 0 } : visibleWindow(currentRows, Math.max(0, active));
  const visibleSessionGroups = tab === 'session' ? windowSessionGroups(sessionView.groups, sessionLimit) : [];
  const activeRendered = tab === 'session'
    ? visibleSessionGroups.some(group => active >= group.startIndex && active < group.startIndex + group.rows.length)
    : active >= pageStart;

  const rowId = (i) => `dsh-output-ref-opt-${String(sessionId).replace(/[^\w-]/g, '')}-${i}`;
  const hover = (i) => controller.hoverGui(sessionId, i);
  const rowKey = (r) => tab === 'file' ? r.key : r.id;
  const pick = (r, index) => { if (counts[tab] > 0) controller.pickKey?.(sessionId, tab, rowKey(r)) ?? controller.pickGui(sessionId, tab, index); };

  let content;
  const tabLoading = tab === 'file' ? fileLoading : tab === 'session' ? (sessionsStatus === 'loading' || sessionsStatus === 'idle') : (pluginsStatus === 'loading' || pluginsStatus === 'idle');
  if (counts[tab] === 0 && tabLoading) {
    content = h('div', { className: 'or-empty', role: 'status' }, h('span', { className: 'or-spinner', 'aria-hidden': true }), en ? 'Loading…' : '正在读取…');
  } else if (counts[tab] === 0) {
    const hasFilters = query !== '';
    const filterHint = tab === 'file'
      ? (en ? 'Try another filename, or clear the filter.' : '试试更短的文件名关键词，或清空筛选。')
      : tab === 'session'
        ? (en ? 'Try another conversation title or workspace keyword.' : '试试其他对话标题或工作区关键词。')
        : (en ? 'Try another plugin name or description.' : '试试其他插件名称或简介关键词。');
    content = h('div', { className: 'or-empty', role: 'status' },
      h('div', { className: 'or-empty-title' }, hasFilters ? (en ? `No ${tab === 'file' ? 'files' : tab === 'session' ? 'conversations' : 'plugins'} match “${query}”` : (tab === 'file' ? `没有文件名包含“${query}”的文件` : tab === 'session' ? `没有匹配“${query}”的对话` : `没有匹配“${query}”的插件`)) : tab === 'file' ? (en ? 'No attributed outputs yet' : '还没有可引用的产出文件') : tab === 'session' ? (en ? 'No conversations available to reference yet' : '还没有可引用的对话') : (en ? 'No plugins with display metadata' : '当前没有可引用的已启用插件')),
      h('div', { className: 'or-empty-hint' }, hasFilters ? filterHint : tab === 'file' ? (en ? 'Delivered files and files you send in this conversation appear here.' : '本会话中明确交付的文件和你发送的文件会出现在这里。') : tab === 'session' ? (en ? 'Conversations from every workspace will appear here.' : '其他工作区的对话也会出现在这里。') : ''));
  } else if (tab === 'file') {
    const makeRow = (r, i) => {
      const selected = i === active;
      // File rows show the filename and, when known, the source conversation. Paths and origin/type
      // tags stay in the catalogue data for scoping and filtering.
      // The "current session" and "workspace" lists are rendered below under their own heading.
      const sourceTitle = sessionTitles.get(r.sessionId) ?? '';
      const sourceLabel = sourceTitle ? (en ? `Source conversation: ${sourceTitle}` : `来源会话：${sourceTitle}`) : '';
      return h('button', { ref: selected ? activeRef : undefined, key: `${r.key}-${i}`, id: rowId(i), type: 'button', role: 'option', 'aria-selected': selected, 'aria-disabled': r.missing === true || undefined, className: `or-item${selected ? ' or-active' : ''}${r.missing ? ' or-missing' : ''}`, onMouseDown: keep, onClick: () => { pick(r, i); focusComposer(); }, onMouseMove: selected ? undefined : () => hover(i), onMouseEnter: selected ? undefined : () => hover(i), 'data-file-key': r.key },
        h('span', { className: 'or-glyph' }, h(FileGlyph, { kind: r.type })),
        h('span', { className: 'or-main' },
          h('span', { className: 'or-file-line' },
            h('span', { className: 'or-name', title: r.missing ? (en ? 'This file is unavailable' : '该文件已不存在') : undefined }, r.name),
            sourceTitle ? h('span', { className: 'or-source', title: sourceLabel, 'aria-label': sourceLabel, 'data-source-session': r.sessionId }, h(ChatGlyph), h('span', { className: 'or-source-name' }, sourceTitle)) : null)),
        r.missing ? h('span', { className: 'or-side' }, h('span', { className: 'or-missing-label' }, en ? 'Unavailable' : '不可用')) : null);
    };
    const renderSection = (title, rows, startIndex, emptyTitle, emptyHint, loading = false, failed = false) => h(React.Fragment, null,
      h('div', { className: 'or-section', role: 'presentation' }, h('span', { className: 'or-section-title' }, title), h('span', { className: 'or-count' }, String(rows.length))),
      rows.length === 0 ? (loading ? h('div', { className: 'or-section-empty or-section-loading', role: 'status' }, en ? 'Loading…' : '正在读取…')
        : failed ? h('div', { className: 'or-section-empty', role: 'status' }, en ? 'Could not load this source.' : '该来源读取失败。')
          : h('div', { className: 'or-section-empty', role: 'status' }, h('div', null, emptyTitle), h('div', { className: 'or-hint' }, emptyHint)))
        : rows.slice(Math.max(0, pageStart - startIndex), Math.max(0, pageStart - startIndex) + PAGE_SIZE).map((r, j) => makeRow(r, startIndex + Math.max(0, pageStart - startIndex) + j)));
    const first = en ? 'Current session files' : '当前会话文件';
    const second = en ? 'Workspace files' : '当前工作区文件';
    content = h(React.Fragment, null,
      renderSection(first, sessionRows, 0, en ? 'No delivered files yet' : '暂无可交付的文件', en ? 'Delivered files and files you send in this conversation appear here.' : '这里只显示本会话中明确交付的文件和你发送的文件。', currentStatus === 'loading' || currentStatus === 'idle', currentStatus === 'failed'),
      renderSection(second, workspaceRows, sessionRows.length, en ? 'No workspace files yet' : '工作区暂无其他交付文件', en ? 'Files explicitly delivered by other conversations in this workspace appear here.' : '这里只显示当前工作区其他对话中明确交付的文件。', workspaceStatus === 'loading' || workspaceStatus === 'idle', workspaceStatus === 'failed'));
  } else if (tab === 'session') {
    const makeSessionRow = (r, i) => {
      const selected = i === active;
      return h('button', { ref: selected ? activeRef : undefined, key: `session-${r.id}-${i}`, id: rowId(i), type: 'button', role: 'option', 'aria-selected': selected, className: `or-item${selected ? ' or-active' : ''}`, onMouseDown: keep, onClick: () => { pick(r, i); focusComposer(); }, onMouseMove: selected ? undefined : () => hover(i), onMouseEnter: selected ? undefined : () => hover(i) },
        h('span', { className: 'or-glyph' }, h(ChatGlyph)),
        h('span', { className: 'or-main' }, h('span', { className: 'or-name', title: r.title }, r.title)),
        h('span', { className: 'or-side or-session-side' }, r.archived ? h('span', { className: 'or-tag' }, en ? 'Archived' : '已归档') : null, h('span', { className: 'or-time' }, relativeTime(r.updatedAt, data.now, en))));
    };
    content = visibleSessionGroups.map((group, groupIndex) => {
      const headingId = `dsh-output-ref-group-${String(sessionId).replace(/[^\w-]/g, '')}-${groupIndex}`;
      return h('div', { key: group.key, className: 'or-workspace-group', role: 'group', 'aria-labelledby': headingId, 'data-workspace-key': group.key, 'data-current': group.isCurrent ? 'true' : undefined },
        h('div', { id: headingId, className: 'or-workspace-heading', role: 'presentation' },
          h('span', { className: 'or-workspace-title', title: group.path || group.title }, group.title),
          h('span', { className: 'or-count' }, String(group.count))),
        group.rows.map((r, j) => makeSessionRow(r, group.startIndex + j)));
    });
  } else {
    content = view.rows.map((r, j) => {
      const i = pageStart + j;
      const selected = i === active;
      return h('button', { ref: selected ? activeRef : undefined, key: `${tab}-${r.id ?? r.sessionId}-${i}`, id: rowId(i), type: 'button', role: 'option', 'aria-selected': selected, className: `or-item${selected ? ' or-active' : ''}`, onMouseDown: keep, onClick: () => { pick(r, i); focusComposer(); }, onMouseMove: selected ? undefined : () => hover(i), onMouseEnter: selected ? undefined : () => hover(i) },
        h('span', { className: 'or-glyph' }, h(PluginGlyph, { icon: r.icon })),
        h('span', { className: 'or-main' },
          h('span', { className: 'or-name' }, r.name),
          h('span', { className: 'or-sub or-plugin-desc', title: r.description }, r.description || (en ? r.id : r.id))));
    });
  }

  const errorText = (() => {
    if (!data.error) return null;
    const failed = data.error;
    const partial = currentRows.length > 0;
    if (!partial) return failed;
    return null;
  })();
  const footer = data.error && !errorText ? (en ? 'Some sources could not be refreshed; showing the available items.' : '部分来源未刷新成功，当前显示的是可用条目。') : null;

  const anchorEl = h('span', { ref: anchorRef, hidden: true, 'aria-hidden': true });
  if (!anchor || typeof document === 'undefined') return anchorEl;
  return h(React.Fragment, null, anchorEl, createPortal(h(MenuSurface, { ref: rootRef, className: 'or-shell', style: { left: anchor.left, width: anchor.width, bottom: anchor.bottom, height }, 'data-height': height, role: 'dialog', 'aria-label': label, 'data-dsh-output-picker': '', 'data-tab': tab, onMouseDown: keep },
    h('div', { className: 'or-tabs', role: 'tablist', 'aria-label': en ? 'Reference type' : '引用分类' },
      TABS.map(([id, zh, enLabel]) => h('button', { key: id, type: 'button', role: 'tab', id: `or-tab-${id}`, 'aria-selected': tab === id, 'aria-controls': 'or-output-tabpanel', tabIndex: -1, className: `or-tab${tab === id ? ' or-tab-active' : ''}`, onMouseDown: keep, onClick: () => { controller.setTab(sessionId, id); focusComposer(); }, 'data-tab': id },
        en ? enLabel : zh, counts[id] > 0 ? h('span', { className: 'or-tab-count', 'aria-hidden': true }, String(counts[id])) : null))),
    h('div', { ref: listRef, id: 'or-output-tabpanel', className: 'or-list', role: 'listbox', 'aria-label': en ? `Suggestions for ${TABS.find(x => x[0] === tab)?.[2]}` : `${TABS.find(x => x[0] === tab)?.[1]}建议`, 'aria-activedescendant': active >= 0 && activeRendered ? rowId(active) : undefined, 'aria-busy': data.loading === true,
      onScroll: tab === 'session' ? (ev) => {
        const el = ev.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight <= 48) {
          setSessionLimit(limit => limit < counts.session ? Math.min(counts.session, limit + PAGE_SIZE) : limit);
        }
      } : undefined }, content),
    errorText ? h('div', { className: 'or-error', role: 'alert' }, errorText === 'session-not-visible' ? (en ? 'This conversation is no longer available. Close and reopen the menu.' : '当前对话不可用了，请关闭菜单后重试。') : (en ? 'Could not load references. Try closing and reopening the menu.' : '读取引用失败，请关闭菜单后重试。')) : null,
    state.notice ? h('div', { className: 'or-error', role: 'alert' }, en ? { missing: 'That file is no longer available.', 'draft-changed': 'The draft changed before insertion; try again.', invalid: 'This file name contains characters that cannot be referenced.', 'invalid-name': 'This file name contains characters that cannot be referenced.', unavailable: 'Reference insertion is unavailable in this composer.' }[state.notice] ?? state.notice : { missing: '该文件已不存在，未插入引用。', 'draft-changed': '草稿已变化，未插入引用；请重试。', invalid: '该文件名包含无法引用的字符。', 'invalid-name': '该文件名包含无法引用的字符。', unavailable: '当前输入框暂不支持插入引用。' }[state.notice] ?? state.notice) : null,
    h('div', { className: 'or-foot' }, h('span', { className: 'or-foot-keys' }, en ? '↑↓ Select  ·  Tab Insert  ·  ←→ Switch  ·  Esc Close' : '↑↓ 选择  ·  Tab 插入  ·  ←→ 切换  ·  Esc 关闭'),
      footer ? h('span', { className: 'or-foot-note' }, footer) : h('span', { className: 'or-foot-note', 'data-status': data.loading ? 'loading' : (data.filesUpdated ? 'fresh' : 'ready') }, data.loading ? (en ? 'Refreshing…' : '刷新中…') : (en ? 'Delivered files; sent attachments are hidden' : '仅显示明确交付的文件，不显示发送的附件')))), document.body));
}

export { TABS };
