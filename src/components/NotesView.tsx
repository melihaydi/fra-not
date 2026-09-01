import React, { useMemo, useRef, useState } from 'react';
import {
  File, Folder, Plus, Trash2, Search, Eye, Edit3, FileText, ChevronDown, ChevronRight, ArrowLeft,
  Star, Archive, MoreVertical, CheckSquare, CalendarDays, Target, FolderKanban, Smile,
} from 'lucide-react';
import { useAppData } from '../store/useAppData';
import { useNavigation } from '../store/useNavigation';
import { useIsMobile } from '../hooks/useIsMobile';
import { Dropdown } from './ui/Dropdown';
import { IconButton } from './ui/Button';

const EMOJI_CHOICES = ['📄', '📝', '💡', '📚', '💰', '📈', '🎯', '🧠', '🚀', '🗂️', '🔬', '⚙️', '🎨', '🏠', '✅', '📌'];

interface BlockTemplate { label: string; snippet: string; }
const BLOCK_TEMPLATES: BlockTemplate[] = [
  { label: 'Paragraf', snippet: '' },
  { label: 'Başlık 1', snippet: '# ' },
  { label: 'Başlık 2', snippet: '## ' },
  { label: 'Başlık 3', snippet: '### ' },
  { label: 'Madde Listesi', snippet: '- ' },
  { label: 'Numaralı Liste', snippet: '1. ' },
  { label: 'Kontrol Listesi', snippet: '- [ ] ' },
  { label: 'Alıntı', snippet: '> ' },
  { label: 'Not Kutusu (Callout)', snippet: '> [!NOTE] ' },
  { label: 'Kod Bloğu', snippet: '```\n\n```' },
  { label: 'Ayırıcı', snippet: '---\n' },
  { label: 'Tablo', snippet: '| Sütun 1 | Sütun 2 |\n| --- | --- |\n|  |  |\n' },
  { label: 'Katlanır Bölüm', snippet: '+++ Başlık\nİçerik\n+++\n' },
];

export const NotesView: React.FC = () => {
  const { notes, tasks, events, projects, addNote, updateNote, toggleFavoriteNote, archiveNote, trashNote } = useAppData();
  const { params, navigate } = useNavigation();
  const isMobile = useIsMobile();

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(params.noteId ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [editMode, setEditMode] = useState(true);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [dragOverNoteId, setDragOverNoteId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Follow an incoming route param (e.g. picked from the command palette)
  // without a setState-in-effect round trip: adjust state during render,
  // React's documented pattern for "reset state when a prop changes".
  const [lastNoteIdParam, setLastNoteIdParam] = useState(params.noteId);
  if (params.noteId && params.noteId !== lastNoteIdParam) {
    setLastNoteIdParam(params.noteId);
    setSelectedNoteId(params.noteId);
  }

  const visibleNotes = useMemo(() => notes.filter((n) => !n.archived && !n.trashed), [notes]);
  const activeNote = useMemo(() => visibleNotes.find((n) => n.id === selectedNoteId) || null, [visibleNotes, selectedNoteId]);

  const toggleFolder = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddNote = (parentId: string | null = null) => {
    const note = addNote(parentId, null);
    setSelectedNoteId(note.id);
    if (parentId) setExpandedFolders((prev) => ({ ...prev, [parentId]: true }));
  };

  const handleUpdateNote = (field: 'title' | 'content', value: string) => {
    if (!selectedNoteId) return;
    updateNote(selectedNoteId, { [field]: value });
  };

  const handleDeleteNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    trashNote(id);
    if (selectedNoteId === id) setSelectedNoteId(null);
  };

  // Slash-command insertion: types "/" -> pick a block type -> the "/" is
  // replaced with that block's markdown snippet at the cursor.
  const handleContentChange = (value: string) => {
    handleUpdateNote('content', value);
    const ta = textareaRef.current;
    if (ta) {
      const pos = ta.selectionStart;
      setShowSlashMenu(pos > 0 && value[pos - 1] === '/');
    }
  };

  const insertBlock = (snippet: string) => {
    const ta = textareaRef.current;
    if (!ta || !activeNote) return;
    const pos = ta.selectionStart;
    const before = activeNote.content.slice(0, pos - 1); // drop the trailing "/"
    const after = activeNote.content.slice(pos);
    const nextContent = `${before}${snippet}${after}`;
    handleUpdateNote('content', nextContent);
    setShowSlashMenu(false);
    requestAnimationFrame(() => {
      ta.focus();
      const caret = before.length + snippet.length;
      ta.setSelectionRange(caret, caret);
    });
  };

  const parseMarkdown = (text: string) => {
    if (!text) return <p className="empty-preview">Boş Sayfa. Yazmaya başlamak için "/" yazarak blok ekleyebilirsin.</p>;
    const lines = text.split('\n');
    let insideCodeBlock = false;
    let codeBlockContent: string[] = [];
    let insideToggle = false;
    let toggleTitle = '';
    let toggleContent: string[] = [];
    const out: React.ReactNode[] = [];

    const renderInline = (line: string) => {
      const withBold = line.split('**');
      return withBold.map((part, i) => {
        if (i % 2 === 1) return <strong key={i}>{part}</strong>;
        const wikiParts = part.split(/(\[\[[^\]]+\]\])/g);
        return wikiParts.map((wp, j) => {
          const m = wp.match(/^\[\[([^\]]+)\]\]$/);
          if (!m) return <React.Fragment key={j}>{wp}</React.Fragment>;
          const target = notes.find((n) => n.title.toLowerCase() === m[1].toLowerCase());
          return (
            <button key={j} type="button" className="wiki-link" onClick={() => target && setSelectedNoteId(target.id)}>
              {m[1]}
            </button>
          );
        });
      });
    };

    lines.forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        if (insideCodeBlock) {
          insideCodeBlock = false;
          out.push(<pre key={idx} className="preview-code-block"><code>{codeBlockContent.join('\n')}</code></pre>);
          codeBlockContent = [];
        } else insideCodeBlock = true;
        return;
      }
      if (insideCodeBlock) { codeBlockContent.push(line); return; }

      if (line.trim().startsWith('+++')) {
        if (insideToggle) {
          insideToggle = false;
          out.push(
            <details key={idx} className="preview-toggle">
              <summary>{toggleTitle}</summary>
              <div>{toggleContent.map((l, i) => <p key={i}>{renderInline(l)}</p>)}</div>
            </details>
          );
          toggleContent = [];
        } else {
          insideToggle = true;
          toggleTitle = line.trim().replace(/^\+\+\+/, '').trim() || 'Detaylar';
        }
        return;
      }
      if (insideToggle) { toggleContent.push(line); return; }

      if (line.trim() === '---') { out.push(<hr key={idx} className="preview-divider-block" />); return; }
      if (line.startsWith('# ')) { out.push(<h1 key={idx} className="preview-h1">{renderInline(line.slice(2))}</h1>); return; }
      if (line.startsWith('## ')) { out.push(<h2 key={idx} className="preview-h2">{renderInline(line.slice(3))}</h2>); return; }
      if (line.startsWith('### ')) { out.push(<h3 key={idx} className="preview-h3">{renderInline(line.slice(4))}</h3>); return; }

      const calloutMatch = line.match(/^>\s*\[!(NOTE|WARNING|TIP|DANGER)\]\s*(.*)$/i);
      if (calloutMatch) {
        out.push(<div key={idx} className={`preview-callout callout-${calloutMatch[1].toLowerCase()}`}>{renderInline(calloutMatch[2])}</div>);
        return;
      }
      if (line.startsWith('> ')) { out.push(<blockquote key={idx} className="preview-blockquote">{renderInline(line.slice(2))}</blockquote>); return; }

      if (line.trim().startsWith('- [ ] ')) {
        out.push(<div key={idx} className="preview-checkbox-item"><input type="checkbox" checked={false} readOnly /><span>{renderInline(line.trim().slice(6))}</span></div>);
        return;
      }
      if (line.trim().startsWith('- [x] ')) {
        out.push(<div key={idx} className="preview-checkbox-item checked"><input type="checkbox" checked readOnly /><span>{renderInline(line.trim().slice(6))}</span></div>);
        return;
      }
      if (/^\|.*\|$/.test(line.trim())) {
        const cells = line.trim().slice(1, -1).split('|').map((c) => c.trim());
        const isSeparator = cells.every((c) => /^-+$/.test(c));
        if (!isSeparator) out.push(<div key={idx} className="preview-table-row">{cells.map((c, i) => <span key={i}>{renderInline(c)}</span>)}</div>);
        return;
      }
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) { out.push(<li key={idx} className="preview-bullet">{renderInline(line.trim().slice(2))}</li>); return; }
      if (/^\d+\.\s/.test(line.trim())) { out.push(<li key={idx} className="preview-numbered">{renderInline(line.trim().replace(/^\d+\.\s/, ''))}</li>); return; }
      if (!line.trim()) { out.push(<div key={idx} className="preview-empty-line" />); return; }
      out.push(<p key={idx} className="preview-paragraph">{renderInline(line)}</p>);
    });

    return out;
  };

  const filteredNotes = useMemo(() => {
    let list = visibleNotes;
    if (filter === 'favorites') list = list.filter((n) => n.favorite);
    if (!searchQuery) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q)));
  }, [visibleNotes, filter, searchQuery]);

  const isFiltering = !!searchQuery || filter === 'favorites';

  const renderNoteList = (parentId: string | null = null, depth = 0) => {
    const currentNotes = isFiltering ? filteredNotes : visibleNotes.filter((n) => n.parentId === parentId);
    if (currentNotes.length === 0) return null;

    return (
      <ul className="note-tree-ul" style={{ paddingLeft: isFiltering ? 0 : depth > 0 ? '12px' : 0 }}>
        {currentNotes.map((note) => {
          const hasChildren = visibleNotes.some((n) => n.parentId === note.id);
          const isExpanded = expandedFolders[note.id] || false;
          const isSelected = note.id === selectedNoteId;

          return (
            <li key={note.id} className="note-tree-li">
              <div
                className={`note-tree-item ${isSelected ? 'selected' : ''} ${dragOverNoteId === note.id ? 'drag-over' : ''}`}
                onClick={() => setSelectedNoteId(note.id)}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/note-id', note.id)}
                onDragOver={(e) => { e.preventDefault(); setDragOverNoteId(note.id); }}
                onDragLeave={() => setDragOverNoteId((id) => (id === note.id ? null : id))}
                onDrop={(e) => {
                  e.preventDefault();
                  const draggedId = e.dataTransfer.getData('text/note-id');
                  if (draggedId && draggedId !== note.id) updateNote(draggedId, { parentId: note.id });
                  setDragOverNoteId(null);
                }}
              >
                {!isFiltering && (
                  <button className="folder-toggle-btn" onClick={(e) => toggleFolder(note.id, e)} style={{ visibility: hasChildren ? 'visible' : 'hidden' }}>
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                )}
                {note.icon ? <span className="item-emoji">{note.icon}</span> : hasChildren ? <Folder size={16} className="item-icon folder-icon" /> : <FileText size={16} className="item-icon file-icon" />}
                <span className="note-item-title">{note.title || 'Başlıksız'}</span>
                {note.favorite && <Star size={12} className="fav-star" fill="currentColor" />}
                <div className="item-actions">
                  <button className="item-action-btn add" onClick={(e) => { e.stopPropagation(); handleAddNote(note.id); }} title="Alt Sayfa Ekle"><Plus size={12} /></button>
                  <button className="item-action-btn delete" onClick={(e) => handleDeleteNote(note.id, e)} title="Çöp Kutusuna Taşı"><Trash2 size={12} /></button>
                </div>
              </div>
              {!isFiltering && isExpanded && renderNoteList(note.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };

  const showSidebar = !isMobile || !activeNote;
  const showEditor = !isMobile || !!activeNote;

  const relatedTasks = activeNote ? tasks.filter((t) => t.noteId === activeNote.id) : [];
  const relatedEvents = activeNote ? events.filter((e) => e.noteId === activeNote.id) : [];
  const backlinks = activeNote ? notes.filter((n) => !n.trashed && n.id !== activeNote.id && n.content.toLowerCase().includes(`[[${activeNote.title.toLowerCase()}]]`)) : [];
  const project = activeNote?.projectId ? projects.find((p) => p.id === activeNote.projectId) : undefined;

  return (
    <div className="notes-view fade-in">
      {showSidebar && (
        <div className="notes-sidebar ui-card">
          <div className="notes-sidebar-header">
            <h3>Sayfalar</h3>
            <IconButton aria-label="Yeni Sayfa Ekle" onClick={() => handleAddNote(null)}><Plus size={16} /></IconButton>
          </div>

          <div className="search-bar-container">
            <Search size={16} className="search-icon" />
            <input type="text" placeholder="Sayfalarda ve etiketlerde ara..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>

          <div className="notes-filter-chips">
            <button className={`filter-chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>Tümü</button>
            <button className={`filter-chip ${filter === 'favorites' ? 'active' : ''}`} onClick={() => setFilter('favorites')}><Star size={11} />Favoriler</button>
          </div>

          <div className="notes-tree-container">
            {visibleNotes.length === 0 ? (
              <div className="empty-notes-prompt">
                <FileText size={32} />
                <p>Henüz not eklenmemiş.</p>
                <button className="btn-secondary btn-sm" onClick={() => handleAddNote(null)}>İlk Sayfanı Oluştur</button>
              </div>
            ) : (
              renderNoteList(null)
            )}
          </div>
        </div>
      )}

      {showEditor && (
        <div className="editor-panel ui-card">
          {activeNote ? (
            <div className="editor-wrapper">
              <div className="editor-toolbar">
                <div className="editor-tab-indicators">
                  {isMobile && <button className="editor-back-btn" onClick={() => setSelectedNoteId(null)} title="Listeye Dön"><ArrowLeft size={18} /></button>}
                  <div className="emoji-picker-wrap">
                    <button className="note-icon-btn" onClick={() => setShowEmojiPicker((v) => !v)} title="Simge Seç">
                      {activeNote.icon || <Smile size={16} />}
                    </button>
                    {showEmojiPicker && (
                      <div className="emoji-picker">
                        {EMOJI_CHOICES.map((e) => (
                          <button key={e} onClick={() => { updateNote(activeNote.id, { icon: e }); setShowEmojiPicker(false); }}>{e}</button>
                        ))}
                        <button onClick={() => { updateNote(activeNote.id, { icon: undefined }); setShowEmojiPicker(false); }} className="emoji-clear">Yok</button>
                      </div>
                    )}
                  </div>
                  <span className="editor-note-title">{activeNote.title}</span>
                </div>

                <div className="editor-toolbar-right">
                  <IconButton aria-label="Favori" onClick={() => toggleFavoriteNote(activeNote.id)}>
                    <Star size={16} fill={activeNote.favorite ? 'currentColor' : 'none'} className={activeNote.favorite ? 'text-warning' : ''} />
                  </IconButton>
                  <div className="editor-mode-toggle">
                    <button className={`toggle-btn ${editMode ? 'active' : ''}`} onClick={() => setEditMode(true)}><Edit3 size={14} /><span>Düzenle</span></button>
                    <button className={`toggle-btn ${!editMode ? 'active' : ''}`} onClick={() => setEditMode(false)}><Eye size={14} /><span>Önizleme</span></button>
                  </div>
                  <Dropdown
                    trigger={<IconButton aria-label="Daha fazla"><MoreVertical size={16} /></IconButton>}
                    items={[
                      { label: 'Arşivle', icon: <Archive size={14} />, onSelect: () => { archiveNote(activeNote.id); setSelectedNoteId(null); } },
                      { label: 'Çöp Kutusuna Taşı', icon: <Trash2 size={14} />, danger: true, onSelect: () => { trashNote(activeNote.id); setSelectedNoteId(null); } },
                    ]}
                  />
                </div>
              </div>

              {editMode ? (
                <div className="editor-input-area">
                  <input type="text" className="editor-title-input" placeholder="Başlıksız Not" value={activeNote.title} onChange={(e) => handleUpdateNote('title', e.target.value)} />
                  <div className="editor-tags-row">
                    <input
                      type="text"
                      className="tags-input"
                      placeholder="Etiketler (virgülle ayır): finans, araştırma..."
                      value={activeNote.tags.join(', ')}
                      onChange={(e) => updateNote(activeNote.id, { tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })}
                    />
                    <select className="project-select" value={activeNote.projectId ?? ''} onChange={(e) => updateNote(activeNote.id, { projectId: e.target.value || null })}>
                      <option value="">Proje Yok</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="textarea-wrap">
                    <textarea
                      ref={textareaRef}
                      className="editor-content-textarea"
                      placeholder='Yazmaya başla... Blok eklemek için "/" yaz.'
                      value={activeNote.content}
                      onChange={(e) => handleContentChange(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Escape') setShowSlashMenu(false); }}
                      onBlur={() => setTimeout(() => setShowSlashMenu(false), 150)}
                    />
                    {showSlashMenu && (
                      <div className="slash-menu">
                        {BLOCK_TEMPLATES.map((b) => (
                          <button key={b.label} onMouseDown={(e) => { e.preventDefault(); insertBlock(b.snippet); }}>{b.label}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="editor-preview-area scrollable">
                  <h1 className="preview-main-title">{activeNote.icon ? `${activeNote.icon} ` : ''}{activeNote.title || 'Başlıksız Not'}</h1>
                  {activeNote.tags.length > 0 && (
                    <div className="preview-tags">{activeNote.tags.map((t) => <span key={t} className="ui-badge ui-badge-accent">#{t}</span>)}</div>
                  )}
                  <hr className="preview-divider" />
                  <div className="markdown-body">{parseMarkdown(activeNote.content)}</div>
                </div>
              )}

              <div className="editor-footer-info">
                <span>Oluşturuldu: {new Date(activeNote.createdAt).toLocaleDateString('tr-TR')} · Son güncelleme: {new Date(activeNote.updatedAt).toLocaleTimeString('tr-TR')}</span>
              </div>
            </div>
          ) : (
            <div className="empty-editor-state">
              <File size={48} className="empty-icon text-muted" />
              <h2>Not Defteri</h2>
              <p>Sol taraftaki menüden bir not seçin veya yeni bir sayfa oluşturarak çalışmaya başlayın.</p>
              <button className="btn-primary" onClick={() => handleAddNote(null)}><Plus size={16} />Yeni Sayfa</button>
            </div>
          )}
        </div>
      )}

      {showEditor && activeNote && !isMobile && (
        <div className="related-panel ui-card">
          <h4 className="section-label">İlgili İçerik</h4>

          {project && (
            <button className="related-item" onClick={() => navigate('projects', { projectId: project.id })}>
              <FolderKanban size={13} style={{ color: project.color }} /> {project.name}
            </button>
          )}

          <div className="related-group">
            <span className="related-group-label"><CheckSquare size={12} /> Görevler</span>
            {relatedTasks.length === 0 ? <p className="muted-line">Yok</p> : relatedTasks.map((t) => (
              <button key={t.id} className="related-item" onClick={() => navigate('tasks', { taskId: t.id })}>{t.title}</button>
            ))}
          </div>

          <div className="related-group">
            <span className="related-group-label"><CalendarDays size={12} /> Etkinlikler</span>
            {relatedEvents.length === 0 ? <p className="muted-line">Yok</p> : relatedEvents.map((e) => (
              <button key={e.id} className="related-item" onClick={() => navigate('calendar')}>{e.title}</button>
            ))}
          </div>

          <div className="related-group">
            <span className="related-group-label"><Target size={12} /> Geri Bağlantılar</span>
            {backlinks.length === 0 ? <p className="muted-line">Yok</p> : backlinks.map((n) => (
              <button key={n.id} className="related-item" onClick={() => setSelectedNoteId(n.id)}>{n.title || 'Başlıksız'}</button>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .notes-view { display: flex; gap: var(--space-4); height: 100%; width: 100%; }
        .notes-sidebar { width: 280px; display: flex; flex-direction: column; gap: var(--space-3); height: 100%; flex-shrink: 0; }
        .notes-sidebar-header { display: flex; justify-content: space-between; align-items: center; }
        .search-bar-container { position: relative; width: 100%; }
        .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
        .search-bar-container input { width: 100%; padding-left: 32px; }

        .notes-filter-chips { display: flex; gap: 6px; }
        .filter-chip { display: inline-flex; align-items: center; gap: 4px; background: var(--bg-app); border: 1px solid var(--border); color: var(--text-secondary); border-radius: var(--radius-pill); padding: 4px 10px; font-size: 11px; font-weight: 600; cursor: pointer; }
        .filter-chip.active { background: var(--accent-bg); border-color: var(--accent); color: var(--accent-light); }

        .notes-tree-container { flex: 1; overflow-y: auto; }
        .empty-notes-prompt { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; height: 100%; text-align: center; color: var(--text-muted); padding: 20px; }
        .empty-notes-prompt p { font-size: 13px; }
        .btn-sm { font-size: 12px; padding: 6px 12px; border-radius: var(--radius-sm); }

        .note-tree-ul { list-style: none; margin: 0; }
        .note-tree-li { margin: 2px 0; }
        .note-tree-item { display: flex; align-items: center; padding: 6px 8px; border-radius: var(--radius-sm); cursor: pointer; transition: background 0.15s ease; position: relative; }
        .note-tree-item:hover { background: var(--bg-card-hover); }
        .note-tree-item.selected { background: var(--accent-bg); }
        .note-tree-item.drag-over { outline: 1px dashed var(--accent); }
        .folder-toggle-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; display: flex; padding: 2px; margin-right: 4px; }
        .item-icon { margin-right: 8px; flex-shrink: 0; }
        .item-emoji { margin-right: 8px; flex-shrink: 0; font-size: 14px; }
        .folder-icon { color: var(--accent-orange); }
        .file-icon { color: var(--text-muted); }
        .fav-star { color: var(--color-warning); margin-left: 6px; flex-shrink: 0; }
        .note-item-title { font-size: 13px; font-weight: 500; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; }
        .note-tree-item.selected .note-item-title { color: var(--text-primary); font-weight: 600; }
        .item-actions { display: none; gap: 4px; position: absolute; right: 8px; background: inherit; padding-left: 8px; }
        .note-tree-item:hover .item-actions { display: flex; }
        .item-action-btn { background: transparent; border: none; padding: 3px; border-radius: 4px; cursor: pointer; color: var(--text-muted); }
        .item-action-btn:hover { background: rgba(255,255,255,0.1); color: var(--text-primary); }
        .item-action-btn.delete:hover { color: var(--color-danger); background: var(--color-danger-bg); }

        .editor-panel { flex: 1; display: flex; flex-direction: column; height: 100%; overflow: hidden; min-width: 0; }
        .editor-wrapper { display: flex; flex-direction: column; height: 100%; }
        .editor-toolbar { display: flex; justify-content: space-between; align-items: center; padding-bottom: var(--space-3); border-bottom: 1px solid var(--border); margin-bottom: var(--space-3); gap: 8px; }
        .editor-tab-indicators { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
        .editor-toolbar-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .editor-note-title { font-weight: 600; font-size: 15px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }

        .emoji-picker-wrap { position: relative; }
        .note-icon-btn { background: var(--bg-app); border: 1px solid var(--border); border-radius: var(--radius-sm); width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 15px; }
        .emoji-picker { position: absolute; top: calc(100% + 6px); left: 0; background: var(--bg-sidebar); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; z-index: 50; box-shadow: var(--shadow); }
        .emoji-picker button { background: transparent; border: none; font-size: 17px; padding: 6px; border-radius: 6px; cursor: pointer; }
        .emoji-picker button:hover { background: var(--bg-card-hover); }
        .emoji-clear { grid-column: span 4; font-size: 11px !important; color: var(--text-muted); }

        .editor-mode-toggle { display: flex; background: var(--bg-app); border-radius: var(--radius-sm); padding: 2px; border: 1px solid var(--border); }
        .toggle-btn { border: none; background: transparent; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }
        .toggle-btn.active { background: var(--bg-card); color: var(--accent-light); }

        .editor-input-area { flex: 1; display: flex; flex-direction: column; gap: var(--space-3); overflow: hidden; }
        .editor-title-input { font-family: var(--font-display); font-size: 30px; font-weight: 800; background: transparent; border: none; color: var(--text-primary); padding: 4px 0; outline: none; width: 100%; letter-spacing: -0.5px; }
        .editor-tags-row { display: flex; gap: 8px; }
        .tags-input { flex: 1; font-size: 12px; }
        .project-select { font-size: 12px; max-width: 160px; }

        .textarea-wrap { position: relative; flex: 1; display: flex; }
        .editor-content-textarea { flex: 1; background: transparent; border: none; color: var(--text-primary); resize: none; padding: 4px 0; font-size: 15.5px; line-height: 1.75; font-family: var(--font-sans); outline: none; width: 100%; }
        .slash-menu { position: absolute; top: 8px; left: 8px; background: var(--bg-sidebar); border: 1px solid var(--border); border-radius: var(--radius-md); box-shadow: var(--shadow); padding: 6px; display: flex; flex-direction: column; gap: 2px; z-index: 40; max-height: 260px; overflow-y: auto; min-width: 180px; }
        .slash-menu button { background: transparent; border: none; text-align: left; padding: 7px 10px; border-radius: var(--radius-sm); font-size: 12.5px; color: var(--text-primary); cursor: pointer; }
        .slash-menu button:hover { background: var(--accent-bg); color: var(--accent-light); }

        .editor-preview-area { flex: 1; overflow-y: auto; text-align: left; padding-right: 8px; }
        .preview-main-title { font-size: 30px; font-weight: 800; margin-bottom: 8px; color: var(--text-primary); letter-spacing: -0.5px; }
        .preview-tags { display: flex; gap: 6px; margin-bottom: 12px; flex-wrap: wrap; }
        .preview-divider { border: none; border-top: 1px solid var(--border); margin-bottom: 20px; }
        .markdown-body { color: var(--text-primary); font-size: 15px; line-height: 1.75; font-family: var(--font-sans); }
        .preview-h1 { font-size: 22px; font-weight: 700; margin: 24px 0 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
        .preview-h2 { font-size: 19px; font-weight: 700; margin: 20px 0 10px; }
        .preview-h3 { font-size: 16px; font-weight: 600; color: var(--accent-light); margin: 18px 0 8px; }
        .preview-paragraph { margin-bottom: 12px; }
        .preview-bullet, .preview-numbered { margin-left: 20px; margin-bottom: 6px; }
        .preview-bullet { list-style-type: disc; }
        .preview-numbered { list-style-type: decimal; }
        .preview-blockquote { border-left: 4px solid var(--accent); background: rgba(168,85,247,0.07); padding: 10px 16px; border-radius: 0 8px 8px 0; margin: 14px 0; }
        .preview-callout { border-radius: var(--radius-md); padding: 12px 14px; margin: 14px 0; border: 1px solid; }
        .callout-note { background: var(--color-info-bg); border-color: var(--color-info); }
        .callout-warning { background: var(--color-warning-bg); border-color: var(--color-warning); }
        .callout-tip { background: var(--color-success-bg); border-color: var(--color-success); }
        .callout-danger { background: var(--color-danger-bg); border-color: var(--color-danger); }
        .preview-checkbox-item { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
        .preview-checkbox-item input { width: 15px; height: 15px; accent-color: var(--accent); }
        .preview-checkbox-item.checked span { text-decoration: line-through; color: var(--text-muted); }
        .preview-code-block { background: #09090c; border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin: 14px 0; overflow-x: auto; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #f4f4f5; }
        .preview-divider-block { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
        .preview-toggle { margin: 12px 0; border: 1px solid var(--border); border-radius: var(--radius-md); padding: 8px 12px; }
        .preview-toggle summary { cursor: pointer; font-weight: 600; }
        .preview-table-row { display: flex; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--border); }
        .preview-table-row span { flex: 1; }
        .preview-empty-line { height: 14px; }
        .empty-preview { color: var(--text-muted); font-style: italic; }
        .wiki-link { background: var(--accent-bg); border: none; color: var(--accent-light); padding: 0 4px; border-radius: 4px; cursor: pointer; font-weight: 600; }

        .editor-footer-info { padding-top: 10px; border-top: 1px solid var(--border); font-size: 11px; color: var(--text-muted); display: flex; justify-content: flex-end; margin-top: 14px; }

        .empty-editor-state { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 16px; color: var(--text-muted); text-align: center; padding: 40px; }
        .empty-editor-state h2 { color: var(--text-primary); }
        .empty-editor-state p { max-width: 320px; font-size: 13px; margin-bottom: 8px; }

        .related-panel { width: 240px; flex-shrink: 0; display: flex; flex-direction: column; gap: var(--space-4); height: 100%; overflow-y: auto; }
        .related-group { display: flex; flex-direction: column; gap: 4px; }
        .related-group-label { display: flex; align-items: center; gap: 6px; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); }
        .related-item { background: none; border: none; text-align: left; padding: 6px 4px; border-radius: var(--radius-sm); font-size: 12.5px; color: var(--text-primary); cursor: pointer; display: flex; align-items: center; gap: 6px; }
        .related-item:hover { background: var(--bg-card-hover); }
        .muted-line { font-size: 11.5px; color: var(--text-muted); padding: 2px 4px; }

        @media (max-width: 1400px) {
          .related-panel { display: none; }
        }

        @media (max-width: 1150px) {
          .notes-view { flex-direction: column; }
          .notes-sidebar { width: 100%; height: 100%; }
          .editor-panel { width: 100%; flex: 1; min-height: 0; }
          .editor-back-btn { background: transparent; border: none; color: var(--text-secondary); display: flex; padding: 6px; margin-right: 2px; border-radius: var(--radius-sm); flex-shrink: 0; }
          .editor-back-btn:hover { background: var(--bg-card); color: var(--text-primary); }
          .editor-title-input { font-size: 22px; }
          .preview-main-title { font-size: 22px; }
          .item-actions { display: flex; position: static; padding-left: 0; margin-left: auto; }
        }
      `}</style>
    </div>
  );
};
