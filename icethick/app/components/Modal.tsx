'use client';

import { useLayoutEffect, useRef } from 'react';

interface ModalProps {
  labelledBy: string;
  className: string;
  onClose: () => void;
  /** Blocks Escape and clicks outside, for example while sending. */
  locked?: boolean;
  children: React.ReactNode;
}

/** Click handler for anything inside a Modal that should close it. */
export const closeModal = (event: React.MouseEvent<HTMLElement>) => event.currentTarget.closest('dialog')?.close();

/** The browser's own dialog: focus stays inside, Escape closes it, and focus returns to the button that opened it. */
export default function Modal({ labelledBy, className, onClose, locked = false, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Opens before the parent's own layout effects, which may move focus inside.
  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={className}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={(event) => { if (locked) event.preventDefault(); }}
      onMouseDown={(event) => { if (!locked && event.target === event.currentTarget) event.currentTarget.close(); }}
    >
      {children}
    </dialog>
  );
}
