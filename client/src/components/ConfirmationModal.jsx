function ConfirmationModal({ confirmation, onClose }) {
    if (!confirmation) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirmation-title"
                className="w-full max-w-md rounded-lg border border-[#303030] bg-[#0B0B0B] p-5 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div>
                    <h2
                        id="confirmation-title"
                        className="text-base font-semibold tracking-tight text-[#F5F5F5]"
                    >
                        {confirmation.title}
                    </h2>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                    {confirmation.message}
                </p>

                <div className="mt-6 flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md border border-[#262626] bg-[#101010] px-3.5 py-2 text-sm font-medium text-[#D4D4D4] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={confirmation.onConfirm}
                        className="rounded-md border border-[#454545] bg-[#1A1A1A] px-3.5 py-2 text-sm font-semibold text-[#F5F5F5] transition-colors hover:bg-[#252525]"
                    >
                        {confirmation.confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ConfirmationModal;