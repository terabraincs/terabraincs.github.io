import { useId, useRef, useState, type ReactNode } from "react";
import { useBodyScrollLock } from "@/lib/useDialogEffects";
import styles from "./FilterDialog.module.css";

type FilterDialogProps = {
  activeCount: number;
  onReset: () => void;
  children: ReactNode;
};

export default function FilterDialog({ activeCount, onReset, children }: FilterDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  useBodyScrollLock(isOpen);

  function open() {
    setIsOpen(true);
    dialogRef.current?.showModal();
    dialogRef.current?.scrollTo(0, 0);
  }

  function handleClose() {
    setIsOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        onClick={open}
        className="h-11 rounded-md border border-[#343844] bg-[#0b0d12] px-3 text-sm font-bold text-[#e5e7eb] transition hover:border-white hover:text-white focus:outline-none focus:ring-2 focus:ring-[#9ca3af]/30"
      >필터{activeCount > 0 ? ` ${activeCount}개` : ""}</button>
      <dialog
        ref={dialogRef}
        className={styles.filterDialog}
        aria-labelledby={titleId}
        onClose={handleClose}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#4b5563] pb-4">
          <h2 id={titleId} className="text-center text-2xl font-black text-[#e5e7eb]">필터</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="border border-[#4b5563] px-3 py-1 text-sm font-bold text-[#9ca3af] transition hover:border-[#9ca3af] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#6b7280]"
          >닫기</button>
        </div>
        <div className="mt-5 space-y-5">{children}</div>
        <div className="mt-6 flex flex-col gap-2 border-t border-[#4b5563] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onReset}
            className="min-h-12 min-w-28 border border-[#5b6270] bg-[#181b22] px-6 py-3 text-base font-black text-[#d1d5db] transition hover:border-[#9ca3af] hover:bg-[#222631] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#6b7280]"
          >초기화</button>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-12 min-w-28 border border-[#6b7280] bg-[#2d333d] px-6 py-3 text-base font-black text-white transition hover:border-[#d1d5db] hover:bg-[#3f4754] focus:outline-none focus:ring-2 focus:ring-[#9ca3af]"
          >확인</button>
        </div>
      </dialog>
    </>
  );
}
