import { Palette } from 'lucide-react';
import { THEME_LIST } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';

function ThemePickerBar({ variant = 'light' }) {
  const { themeId, setTheme } = useTheme();
  const isDark = variant === 'dark';

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 backdrop-blur-md ${
        isDark
          ? 'border-white/20 bg-white/10 text-white'
          : 'border-slate-200 bg-white/90 text-slate-700 shadow-xs'
      }`}
    >
      <Palette className="h-3.5 w-3.5 shrink-0 opacity-80" />
      <span className="hidden text-xs font-medium sm:inline">Theme:</span>
      <div className="flex items-center gap-1.5" role="group" aria-label="Color templates">
        {THEME_LIST.map((item) => {
          const isActive = item.id === themeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              title={item.name}
              aria-label={`Select ${item.name} theme`}
              aria-pressed={isActive}
              className={`h-5 w-5 rounded-full bg-gradient-to-br ${item.swatch} transition-transform hover:scale-110 ${
                isActive
                  ? isDark
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-transparent scale-110'
                    : 'ring-2 ring-slate-900 ring-offset-2 scale-110'
                  : 'opacity-80 hover:opacity-100'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

export default ThemePickerBar;
