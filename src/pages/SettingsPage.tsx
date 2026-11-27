import React from 'react';
import { RotateCcw, Settings2, Shield, WifiOff } from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_METADATA } from '../engine/classifier';
import { AppSettings, AppTheme, PIICategory, RedactionMode } from '../types';

interface SettingsPageProps {
  settings: AppSettings;
  isOffline: boolean;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onResetSettings: () => void;
  onSyncCustomLabel: (label: string) => void;
  onSyncDefaultMode: (mode: RedactionMode) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  isOffline,
  onUpdateSettings,
  onResetSettings,
  onSyncCustomLabel,
  onSyncDefaultMode,
}) => {
  const toggleCategory = (cat: PIICategory) => {
    onUpdateSettings((prev) => ({
      ...prev,
      rules: {
        ...prev.rules,
        enabledCategories: {
          ...prev.rules.enabledCategories,
          [cat]: !prev.rules.enabledCategories[cat],
        },
      },
    }));
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <section className="rounded-2xl bg-gradient-to-r from-[#081533]/90 via-[#101c45]/90 to-[#19133d]/90 border border-cyan-400/30 p-6 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold pg-text-aurora flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-cyan-300" />
            Platform Settings &amp; Detection Preferences
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Only non-sensitive UI and rule preferences are saved locally. Documents,
            detections, and pseudonym mappings are never persisted.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-semibold text-cyan-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </section>

      {/* Theme & General Preferences */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-gradient-to-br from-[#081533]/90 to-[#0e224b]/90 border border-cyan-400/25 p-6 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-cyan-200">
            Dark Palette &amp; Session Controls
          </h3>

          <div>
            <label
              htmlFor="pg-theme-select"
              className="block text-xs font-semibold text-slate-200 mb-1"
            >
              Dark Backdrop Variant
            </label>
            <select
              id="pg-theme-select"
              value={settings.theme}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  theme: e.target.value as AppTheme,
                }))
              }
              className="w-full rounded-xl border border-cyan-400/35 bg-slate-950/80 px-3 py-2 text-xs text-white"
            >
              <option value="midnight-vault">Midnight Aurora Dark (Default)</option>
              <option value="navy-light">Deep Indigo Cyber Dark</option>
              <option value="slate-clean">Emerald Matrix Dark</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pg-max-size"
              className="block text-xs font-semibold text-slate-200 mb-1"
            >
              Maximum File Size Limit (MB)
            </label>
            <input
              id="pg-max-size"
              type="number"
              min={1}
              max={50}
              value={settings.maxFileSizeMB}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  maxFileSizeMB: Math.min(
                    50,
                    Math.max(1, Number(e.target.value) || 10)
                  ),
                }))
              }
              className="w-full rounded-xl border border-cyan-400/35 bg-slate-950/80 px-3 py-2 text-xs text-white"
            />
          </div>

          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer pt-1">
            <span>Auto-clear volatile session on tab close/unload</span>
            <input
              type="checkbox"
              checked={settings.autoClearOnUnload}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  autoClearOnUnload: e.target.checked,
                }))
              }
              className="rounded border-cyan-400/50 bg-slate-900 text-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>Neutralize CSV formula injection (=, +, -, @) on export</span>
            <input
              type="checkbox"
              checked={settings.neutralizeCsvFormulas}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  neutralizeCsvFormulas: e.target.checked,
                }))
              }
              className="rounded border-cyan-400/50 bg-slate-900 text-cyan-500"
            />
          </label>
        </div>

        {/* Redaction Preferences */}
        <div className="rounded-2xl bg-gradient-to-br from-[#131036]/90 to-[#1f1342]/90 border border-fuchsia-400/25 p-6 shadow-lg space-y-4">
          <h3 className="text-sm font-bold text-fuchsia-200">
            Default Redaction &amp; Partial Mask Preferences
          </h3>

          <div>
            <label
              htmlFor="pg-default-mode"
              className="block text-xs font-semibold text-slate-200 mb-1"
            >
              Default Redaction Mode
            </label>
            <select
              id="pg-default-mode"
              value={settings.defaultRedactionMode}
              onChange={(e) => {
                const mode = e.target.value as RedactionMode;
                onUpdateSettings((prev) => ({
                  ...prev,
                  defaultRedactionMode: mode,
                }));
                onSyncDefaultMode(mode);
              }}
              className="w-full rounded-xl border border-fuchsia-400/35 bg-slate-950/80 px-3 py-2 text-xs text-white"
            >
              <option value="full">Full Masking ([REDACTED])</option>
              <option value="partial">Partial Masking</option>
              <option value="pseudonym">Consistent Pseudonymization</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pg-custom-mask"
              className="block text-xs font-semibold text-slate-200 mb-1"
            >
              Custom Full Mask Label
            </label>
            <input
              id="pg-custom-mask"
              type="text"
              value={settings.customFullMaskLabel}
              onChange={(e) => {
                const val = e.target.value;
                onUpdateSettings((prev) => ({
                  ...prev,
                  customFullMaskLabel: val,
                }));
                onSyncCustomLabel(val);
              }}
              className="w-full rounded-xl border border-fuchsia-400/35 bg-slate-950/80 px-3 py-2 text-xs font-mono text-cyan-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pg-phone-digits"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Phone Visible Trailing Digits
              </label>
              <input
                id="pg-phone-digits"
                type="number"
                min={0}
                max={6}
                value={settings.partialMaskPrefs.phoneVisibleDigits}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    partialMaskPrefs: {
                      ...prev.partialMaskPrefs,
                      phoneVisibleDigits: Math.min(
                        6,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    },
                  }))
                }
                className="w-full rounded-xl border border-fuchsia-400/35 bg-slate-950/80 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label
                htmlFor="pg-card-digits"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Card Visible Trailing Digits
              </label>
              <input
                id="pg-card-digits"
                type="number"
                min={0}
                max={4}
                value={settings.partialMaskPrefs.cardVisibleDigits}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    partialMaskPrefs: {
                      ...prev.partialMaskPrefs,
                      cardVisibleDigits: Math.min(
                        4,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    },
                  }))
                }
                className="w-full rounded-xl border border-fuchsia-400/35 bg-slate-950/80 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>Preserve email domain in partial mask mode</span>
            <input
              type="checkbox"
              checked={settings.partialMaskPrefs.emailPreserveDomain}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  partialMaskPrefs: {
                    ...prev.partialMaskPrefs,
                    emailPreserveDomain: e.target.checked,
                  },
                }))
              }
              className="rounded border-fuchsia-400/50 bg-slate-900 text-fuchsia-500"
            />
          </label>
        </div>
      </section>

      {/* Detection Category Toggles */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#0b233b]/90 border border-indigo-400/25 p-6 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-cyan-200">
            Detection Engine Category Rules
          </h3>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.rules.allowInternationalPhones}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    allowInternationalPhones: e.target.checked,
                  },
                }))
              }
              className="rounded border-cyan-400/50 bg-slate-900 text-cyan-500"
            />
            <span>Detect international (+country) phone formats</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_METADATA[cat];
            const enabled = settings.rules.enabledCategories[cat];
            return (
              <label
                key={cat}
                className={`rounded-xl border p-3 flex items-start gap-2.5 cursor-pointer transition ${
                  enabled
                    ? 'border-cyan-400/35 bg-slate-950/60'
                    : 'border-slate-700/70 bg-slate-950/30 opacity-60'
                }`}
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => toggleCategory(cat)}
                  className="mt-0.5 rounded border-cyan-400/50 bg-slate-900 text-cyan-500"
                />
                <div className="text-xs">
                  <div className="font-bold text-white">{meta.label}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {meta.riskDescription}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Offline & App Info */}
      <section className="rounded-2xl bg-gradient-to-r from-[#071e26]/90 via-[#0d1d42]/90 to-[#14143d]/90 border border-emerald-400/25 p-6 shadow-lg grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-300">
        <div className="space-y-1.5">
          <div className="font-bold text-cyan-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-cyan-300" />
            Offline PWA Status
          </div>
          <p>
            Current Network State:{' '}
            <strong className="text-white">
              {isOffline ? 'Offline' : 'Online'}
            </strong>
            . Service Worker caches static application shell assets only so
            PrivacyGuard continues functioning offline without external
            connections.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="font-bold text-emerald-200 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-300" />
            PrivacyGuard v1.0.0 — Privacy Policy Summary
          </div>
          <p>
            100% client-side execution. Zero document uploads, zero server
            telemetry, zero third-party CDNs, and zero persistent document
            storage.
          </p>
        </div>
      </section>
    </div>
  );
};
