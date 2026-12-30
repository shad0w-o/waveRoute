import { useEffect } from 'react';

export function useKeyboardNav({
  onTogglePlay,
  onOpenSearch,
  onCloseOverlays,
  onRandom,
  onPrev,
  onNext,
  onToggleMute
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch?.();
        return;
      }

      if (e.key === 'Escape') {
        onCloseOverlays?.();
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case '/':
          e.preventDefault();
          onOpenSearch?.();
          break;
        case ' ':
          e.preventDefault();
          onTogglePlay?.();
          break;
        case 'r':
          onRandom?.();
          break;
        case 'm':
          onToggleMute?.();
          break;
        case 'arrowleft':
          onPrev?.();
          break;
        case 'arrowright':
          onNext?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCloseOverlays, onNext, onOpenSearch, onPrev, onRandom, onToggleMute, onTogglePlay]);
}
