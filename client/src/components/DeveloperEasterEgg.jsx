import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function DeveloperEasterEgg() {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef(null);
  const clickSequenceRef = useRef({ count: 0, lastClickAt: 0 });

  useEffect(() => {
    function handleBrandClick(event) {
      if (!(event.target instanceof Element) || !event.target.closest('.brand-mark')) return;

      const now = Date.now();
      const previous = clickSequenceRef.current;
      const count = now - previous.lastClickAt <= 1800 ? previous.count + 1 : 1;
      clickSequenceRef.current = { count, lastClickAt: now };

      if (count === 5) {
        clickSequenceRef.current.count = 0;
        setOpen(true);
      }
    }

    function handleShortcut(event) {
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        setOpen(true);
      }
    }

    document.addEventListener('click', handleBrandClick);
    window.addEventListener('keydown', handleShortcut);
    return () => {
      document.removeEventListener('click', handleBrandClick);
      window.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handleDialogKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeButtonRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleDialogKeyDown);
    return () => {
      window.removeEventListener('keydown', handleDialogKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        className="modal developer-easter-egg-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="developer-easter-egg-title"
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow"><Sparkles size={14} /> Por trás da plataforma</span>
            <h3 id="developer-easter-egg-title">Conheça o desenvolvedor</h3>
          </div>
          <button ref={closeButtonRef} className="icon-only" type="button" onClick={() => setOpen(false)} aria-label="Fechar informações do desenvolvedor">
            <X size={18} />
          </button>
        </div>
        <p className="developer-easter-egg-copy">Uma curiosidade para quem chegou até aqui: este projeto foi desenvolvido por João Henrique.</p>
        <dl className="developer-easter-egg-details">
          <div>
            <dt>Formação técnica</dt>
            <dd>
              <span>Técnico em Desenvolvimento de Sistemas</span>
              <span>Técnico em Informática para Internet</span>
              <span>Técnico em Redes de Computadores</span>
            </dd>
          </div>
          <div>
            <dt>Atuação no projeto</dt>
            <dd>Responsável técnico pelo projeto e pelo desenvolvimento da plataforma.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
