import { Check, Palette, Sparkles } from 'lucide-react';
import { THEME_LIST } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';

function ThemesPage() {
  const { theme, themeId, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl bg-gradient-to-r ${theme.heroGradient} p-6 text-white shadow-sm sm:p-8`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Palette className="h-3.5 w-3.5" />
              <span>Workspace Appearance</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Color Templates
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Choose a color template to transform your sidebar, buttons,
              banners, and per-page background colors.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm backdrop-blur-xs">
            <p className="text-xs text-white/75">Active Template</p>
            <p className="font-semibold">{theme.name}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {THEME_LIST.map((item) => {
          const isSelected = item.id === themeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                isSelected
                  ? 'border-slate-900 ring-2 ring-slate-900/15 shadow-sm'
                  : 'border-slate-200'
              }`}
            >
              {/* Gradient Banner Preview */}
              <div
                className={`relative h-28 w-full bg-gradient-to-r ${item.swatch} p-4`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                    <Sparkles className="h-3 w-3" />
                    {item.name}
                  </span>
                  {isSelected && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900 shadow-xs">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </div>

              {/* Per-page background swatches */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-medium text-slate-400 uppercase">
                    Page Background Palette
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    <div
                      title="Sign In Page"
                      className={`h-6 rounded-md border border-slate-200 ${item.pageBackgrounds.login}`}
                    />
                    <div
                      title="Register Page"
                      className={`h-6 rounded-md border border-slate-200 ${item.pageBackgrounds.register}`}
                    />
                    <div
                      title="Overview Page"
                      className={`h-6 rounded-md border border-slate-200 ${item.pageBackgrounds.overview}`}
                    />
                    <div
                      title="Leads Page"
                      className={`h-6 rounded-md border border-slate-200 ${item.pageBackgrounds.leads}`}
                    />
                    <div
                      title="Follow-Ups Page"
                      className={`h-6 rounded-md border border-slate-200 ${item.pageBackgrounds.followups}`}
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ThemesPage;
