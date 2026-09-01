import { useRef, useState } from 'react';
import { User, Palette, Bell, Keyboard, Database, LogOut, Upload, Download, Shield } from 'lucide-react';
import { useAppData } from '../../store/useAppData';
import { useNavigation } from '../../store/useNavigation';
import { useAuth } from '../../context/useAuth';
import { Button } from '../ui/Button';

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: 'Ctrl/Cmd + K', label: 'Komut paletini aç' },
  { keys: 'Ctrl/Cmd + P', label: 'Ara' },
  { keys: 'Ctrl/Cmd + N', label: 'Yeni not' },
  { keys: 'Ctrl/Cmd + Shift + T', label: 'Yeni görev' },
  { keys: 'Ctrl/Cmd + Shift + C', label: 'Yeni etkinlik' },
  { keys: 'Esc', label: 'Açık pencereyi kapat' },
];

export function SettingsView() {
  const { stats, setStats, exportData, importData } = useAppData();
  const { theme, setTheme, notificationsEnabled, setNotificationsEnabled } = useNavigation();
  const { user, signOut } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [usernameDraft, setUsernameDraft] = useState(stats.username ?? '');
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Lütfen 2MB'dan küçük bir fotoğraf seçin.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setStats((prev) => ({ ...prev, avatarUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fra-not-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        if (!data.stats || !Array.isArray(data.notes) || !Array.isArray(data.tasks)) throw new Error('invalid');
        if (window.confirm('İçe aktarma, mevcut tüm verinin üzerine yazacak. Devam edilsin mi?')) {
          importData(data);
          setImportMessage('Veriler başarıyla içe aktarıldı.');
        }
      } catch {
        setImportMessage('Dosya okunamadı. Geçerli bir Fra-NOT dışa aktarım dosyası seçtiğinden emin ol.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="page settings-view">
      <div className="page-header">
        <div>
          <h1>Ayarlar</h1>
          <p className="page-subtitle">Hesabını, görünümü ve verilerini yönet.</p>
        </div>
      </div>

      <div className="settings-grid">
        <section className="ui-card">
          <h2 className="settings-heading"><User size={16} /> Profil</h2>
          <div className="settings-row">
            <div className="profile-avatar" onClick={() => fileInputRef.current?.click()}>
              {stats.avatarUrl ? <img src={stats.avatarUrl} alt="Avatar" /> : <span>{(stats.username || 'G').charAt(0).toUpperCase()}</span>}
            </div>
            <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
            <div className="settings-field">
              <label>Kullanıcı Adı</label>
              <div className="settings-inline-form">
                <input value={usernameDraft} onChange={(e) => setUsernameDraft(e.target.value)} maxLength={20} />
                <Button size="sm" variant="secondary" onClick={() => setStats((prev) => ({ ...prev, username: usernameDraft.trim() || prev.username }))}>Kaydet</Button>
              </div>
            </div>
          </div>
          <div className="settings-row">
            <span className="muted-line">{user ? `Giriş yapıldı: ${user.email}` : 'Misafir modundasın — veriler bu cihazda saklanır.'}</span>
            {user && <Button size="sm" variant="ghost" onClick={signOut}><LogOut size={13} />Çıkış Yap</Button>}
          </div>
        </section>

        <section className="ui-card">
          <h2 className="settings-heading"><Palette size={16} /> Görünüm</h2>
          <div className="settings-row">
            <span>Tema</span>
            <div className="ui-segmented">
              <button className={`ui-segmented-item ${theme === 'dark' ? 'active' : ''}`} onClick={() => setTheme('dark')}>Koyu</button>
              <button className={`ui-segmented-item ${theme === 'light' ? 'active' : ''}`} onClick={() => setTheme('light')}>Açık</button>
            </div>
          </div>
        </section>

        <section className="ui-card">
          <h2 className="settings-heading"><Bell size={16} /> Bildirimler</h2>
          <div className="settings-row">
            <span>Etkinlik hatırlatmaları</span>
            <label className="switch">
              <input type="checkbox" checked={notificationsEnabled} onChange={(e) => setNotificationsEnabled(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>
          <p className="muted-line">Açıkken, saatli takvim etkinliklerin için başlama anında bildirim alırsın.</p>
        </section>

        <section className="ui-card">
          <h2 className="settings-heading"><Keyboard size={16} /> Klavye Kısayolları</h2>
          <ul className="shortcut-list">
            {SHORTCUTS.map((s) => (
              <li key={s.keys}><kbd>{s.keys}</kbd><span>{s.label}</span></li>
            ))}
          </ul>
        </section>

        <section className="ui-card">
          <h2 className="settings-heading"><Database size={16} /> Veri</h2>
          <div className="settings-row">
            <span>Tüm verini JSON olarak dışa aktar</span>
            <Button size="sm" variant="secondary" onClick={handleExport}><Download size={13} />Dışa Aktar</Button>
          </div>
          <div className="settings-row">
            <span>Yedekten geri yükle</span>
            <Button size="sm" variant="secondary" onClick={() => importInputRef.current?.click()}><Upload size={13} />İçe Aktar</Button>
            <input type="file" ref={importInputRef} accept="application/json" style={{ display: 'none' }} onChange={handleImportFile} />
          </div>
          {importMessage && <p className="muted-line">{importMessage}</p>}
        </section>

        <section className="ui-card">
          <h2 className="settings-heading"><Shield size={16} /> Gizlilik</h2>
          <p className="muted-line">Misafir modunda tüm verilerin yalnızca bu cihazda saklanır. Giriş yaptığında verilerin hesabınla ilişkilendirilir ve şifreli bağlantı üzerinden yalnızca senin erişebileceğin şekilde senkronize edilir.</p>
        </section>
      </div>

      <style>{`
        .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
        .settings-heading { display: flex; align-items: center; gap: 8px; font-size: 14px; margin-bottom: var(--space-3); }
        .settings-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: 8px 0; }
        .settings-field { display: flex; flex-direction: column; gap: 6px; flex: 1; }
        .settings-inline-form { display: flex; gap: 8px; }
        .settings-inline-form input { flex: 1; }
        .profile-avatar { width: 52px; height: 52px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-light)); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 18px; cursor: pointer; overflow: hidden; flex-shrink: 0; }
        .profile-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .muted-line { font-size: 12px; color: var(--text-muted); }

        .shortcut-list { display: flex; flex-direction: column; gap: 8px; }
        .shortcut-list li { display: flex; align-items: center; gap: 10px; font-size: 12.5px; color: var(--text-secondary); }

        .switch { position: relative; display: inline-block; width: 38px; height: 22px; }
        .switch input { opacity: 0; width: 0; height: 0; }
        .switch-track { position: absolute; inset: 0; background: var(--border); border-radius: 999px; transition: background 0.2s; cursor: pointer; }
        .switch-track::before { content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: transform 0.2s; }
        .switch input:checked + .switch-track { background: var(--accent); }
        .switch input:checked + .switch-track::before { transform: translateX(16px); }

        @media (max-width: 1150px) {
          .settings-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
