import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../services/api/base';
import {
  appBannersAPI,
  BANNER_IMAGE_MAX_BYTES,
  BANNER_IMAGE_TYPES,
  BANNER_SCREEN_LABELS,
  BANNER_SCREENS,
  type AppBanner,
  type BannerScreen,
} from '../../services/api/appBanners';
import {
  AstroAlert,
  AstroPageHeader,
  astroBtn,
  astroBtnOutline,
  astroBtnOutlineSm,
  astroBtnDangerSm,
  astroCard,
  thClass,
  tdClass,
} from './components/astroUi';
import { astroFieldClass, astroLabelClass } from './utils/astroProfileUtils';

type FormState = {
  id: string | null;
  name: string;
  screen: BannerScreen | '';
  never: boolean;
  expiryDate: string;
  /** New image as a data URL (only when picked). */
  image: string | null;
  /** What the preview shows: the new image, or the banner's current one. */
  preview: string | null;
};

const emptyForm: FormState = { id: null, name: '', screen: '', never: true, expiryDate: '', image: null, preview: null };

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image'));
    reader.readAsDataURL(file);
  });
}

function formatExpiry(b: AppBanner) {
  if (!b.expiryDate) return 'Never';
  const [y, m, d] = b.expiryDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Today in India (YYYY-MM-DD), the earliest expiry date to offer. */
function todayInIndia() {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

/** StarPower app configuration: custom banners the app shows (sent with its config). */
export default function AstroAppConfig() {
  const [banners, setBanners] = useState<AppBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [screenFilter, setScreenFilter] = useState<BannerScreen | 'all'>('all');
  const shown = screenFilter === 'all' ? banners : banners.filter((b) => b.screen === screenFilter);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setBanners(await appBannersAPI.list());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openAdd = () => {
    setFormError(null);
    // Adding while a screen is filtered: start on that screen.
    setForm({ ...emptyForm, screen: screenFilter === 'all' ? '' : screenFilter });
  };

  const openEdit = (b: AppBanner) => {
    setFormError(null);
    setForm({
      id: b.id,
      name: b.name,
      screen: b.screen,
      never: b.expiryDate == null,
      expiryDate: b.expiryDate ?? '',
      image: null,
      preview: b.imageUrl,
    });
  };

  const pickImage = async (file: File | undefined) => {
    if (!file || !form) return;
    if (!BANNER_IMAGE_TYPES.includes(file.type)) {
      setFormError('Image must be JPG, PNG or WebP.');
      return;
    }
    if (file.size > BANNER_IMAGE_MAX_BYTES) {
      setFormError(`Image is ${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is 2 MB.`);
      return;
    }
    try {
      const dataUrl = await readAsDataUrl(file);
      setFormError(null);
      setForm((f) => (f ? { ...f, image: dataUrl, preview: dataUrl } : f));
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not read the image');
    }
  };

  const save = async () => {
    if (!form) return;
    const name = form.name.trim();
    if (!name) return setFormError('Name is required.');
    if (!form.screen) return setFormError('Choose the screen the banner shows on.');
    const screen = form.screen;
    if (!form.id && !form.image) return setFormError('Choose an image.');
    if (!form.never && !form.expiryDate) return setFormError('Pick an expiry date, or choose Never.');
    const expiryDate = form.never ? null : form.expiryDate;
    try {
      setSaving(true);
      setFormError(null);
      if (form.id) {
        await appBannersAPI.update(form.id, { name, screen, expiryDate, ...(form.image ? { image: form.image } : {}) });
        setSuccess(`Saved "${name}".`);
      } else {
        await appBannersAPI.create({ name, screen, expiryDate, image: form.image! });
        setSuccess(`Added "${name}".`);
      }
      setForm(null);
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : 'Could not save the banner');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: AppBanner) => {
    if (!window.confirm(`Delete the banner "${b.name}"? The app stops showing it.`)) return;
    try {
      await appBannersAPI.remove(b.id);
      setSuccess(`Deleted "${b.name}".`);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not delete the banner');
    }
  };

  return (
    <div className="space-y-6">
      <AstroPageHeader
        title="StarPower app config"
        description="Custom banners shown in the StarPower app. Expired banners stop showing automatically."
        action={
          <button type="button" onClick={openAdd} className={astroBtn}>
            Add banner
          </button>
        }
      />

      {error && <AstroAlert type="error" message={error} onDismiss={() => setError(null)} />}
      {success && <AstroAlert type="success" message={success} onDismiss={() => setSuccess(null)} />}

      {form && (
        <div className={`${astroCard} p-5 space-y-4`}>
          <h2 className="font-semibold text-gray-900 dark:text-white">{form.id ? 'Edit banner' : 'Add banner'}</h2>
          {formError && <AstroAlert type="error" message={formError} onDismiss={() => setFormError(null)} />}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className={astroLabelClass}>Name</label>
                <input
                  value={form.name}
                  maxLength={120}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Diwali offer"
                  className={astroFieldClass}
                />
              </div>
              <div>
                <label className={astroLabelClass}>Screen</label>
                <div className="flex flex-wrap gap-2">
                  {BANNER_SCREENS.map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setForm({ ...form, screen: sc })}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${
                        form.screen === sc
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800'
                      }`}
                    >
                      {BANNER_SCREEN_LABELS[sc]}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-gray-500">The app screen this banner appears on.</p>
              </div>
              <div>
                <label className={astroLabelClass}>Expiry</label>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={form.never}
                      onChange={() => setForm({ ...form, never: true })}
                    />
                    Never
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={!form.never}
                      onChange={() => setForm({ ...form, never: false })}
                    />
                    On date
                  </label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    min={todayInIndia()}
                    disabled={form.never}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value, never: false })}
                    className={`${astroFieldClass} w-auto`}
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">Shown through the end of that day (India time).</p>
              </div>
              <div>
                <label className={astroLabelClass}>Image</label>
                <input
                  type="file"
                  accept={BANNER_IMAGE_TYPES.join(',')}
                  onChange={(e) => void pickImage(e.target.files?.[0])}
                  className="block text-sm text-gray-700 dark:text-gray-300"
                />
                <p className="mt-1 text-xs text-gray-500">
                  JPG, PNG or WebP, up to 2 MB. Wide images work best (16:9, e.g. 1200 × 675).
                  {form.id ? ' Leave empty to keep the current image.' : ''}
                </p>
              </div>
            </div>
            <div>
              <p className={astroLabelClass}>Preview</p>
              {form.preview ? (
                <img
                  src={form.preview}
                  alt=""
                  className="w-full max-w-md rounded-xl border border-gray-200 object-cover dark:border-gray-700"
                />
              ) : (
                <div className="flex aspect-video w-full max-w-md items-center justify-center rounded-xl border border-dashed border-gray-300 text-sm text-gray-400 dark:border-gray-600">
                  No image yet
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => void save()} disabled={saving} className={astroBtn}>
              {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add banner'}
            </button>
            <button type="button" onClick={() => setForm(null)} disabled={saving} className={astroBtnOutline}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className={`${astroCard} overflow-hidden`}>
        <div className="border-b border-brand-100 px-5 py-4 dark:border-brand-900/40">
          <h2 className="font-semibold text-gray-900 dark:text-white">Custom banners</h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Sent to the app with its config, by screen (newest first). Only banners that have not expired are sent.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['all', ...BANNER_SCREENS] as const).map((sc) => {
              const count = sc === 'all' ? banners.length : banners.filter((b) => b.screen === sc).length;
              return (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScreenFilter(sc)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    screenFilter === sc
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {sc === 'all' ? 'All' : BANNER_SCREEN_LABELS[sc]} ({count})
                </button>
              );
            })}
          </div>
        </div>
        {loading ? (
          <p className="p-8 text-center text-gray-500">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="p-8 text-center text-gray-500">
            {banners.length === 0
              ? 'No banners yet. Add one to show it in the app.'
              : `No ${screenFilter === 'all' ? '' : BANNER_SCREEN_LABELS[screenFilter] + ' '}banners.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-brand-100 dark:divide-brand-900/40">
              <thead className="bg-brand-50/80 dark:bg-brand-950/30">
                <tr>
                  <th className={thClass}>Image</th>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Screen</th>
                  <th className={thClass}>Expiry</th>
                  <th className={thClass}>ID</th>
                  <th className={thClass}></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-50 dark:divide-brand-900/20">
                {shown.map((b) => (
                  <tr key={b.id} className={b.active ? '' : 'opacity-60'}>
                    <td className={tdClass}>
                      <a href={b.imageUrl} target="_blank" rel="noreferrer">
                        <img src={b.imageUrl} alt="" className="h-14 w-24 rounded-lg object-cover" />
                      </a>
                    </td>
                    <td className={tdClass}>
                      <p className="font-medium text-gray-900 dark:text-white">{b.name}</p>
                    </td>
                    <td className={tdClass}>{BANNER_SCREEN_LABELS[b.screen] ?? b.screen}</td>
                    <td className={tdClass}>
                      {formatExpiry(b)}
                      {!b.active && (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                          Expired
                        </span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <span className="font-mono text-xs text-gray-500">{b.id.slice(0, 8)}</span>
                    </td>
                    <td className={tdClass}>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => openEdit(b)} className={astroBtnOutlineSm}>
                          Edit
                        </button>
                        <button type="button" onClick={() => void remove(b)} className={astroBtnDangerSm}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
