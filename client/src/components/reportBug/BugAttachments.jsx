import { LuX, LuImagePlus } from "react-icons/lu";

const BugAttachments = ({
    selectedImages,
    attachmentError,
    creating,
    handleImageSelection,
    handleRemoveImage,
}) => {
    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Attachments
                </h2>

                <p className="text-sm leading-relaxed text-[#8A8A8A]">
                    Add screenshots or images to help developers understand
                    the bug.
                </p>
            </div>

            <label className="group flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#383838] bg-[#101010] px-4 py-7 text-center transition-colors duration-200 hover:border-[#505050] hover:bg-[#141414]">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#303030] bg-[#191919] text-[#D4D4D4] transition-colors duration-200 group-hover:border-[#454545]">
                    <LuImagePlus size={19} />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-1 text-sm">
                    <span className="font-medium text-[#E5E5E5]">
                        Drop images here or
                    </span>

                    <span className="font-semibold text-white underline underline-offset-2">
                        browse files
                    </span>
                </div>

                <span className="mt-2 text-xs text-[#737373]">
                    Supported formats: PNG, JPG, WEBP · Up to 5 MB
                </span>

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={creating}
                    onChange={handleImageSelection}
                    className="hidden"
                />
            </label>

            {attachmentError && (
                <p className="text-sm leading-relaxed text-[#D4D4D4]">
                    {attachmentError}
                </p>
            )}

            {selectedImages.length > 0 && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-[#D4D4D4]">
                            Selected Images
                        </p>

                        <span className="text-xs tabular-nums text-[#737373]">
                            {selectedImages.length} selected
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {selectedImages.map((image, index) => (
                            <div
                                key={image.preview}
                                className="group relative min-w-0 overflow-hidden rounded-lg border border-[#262626] bg-[#101010] transition-colors duration-200 hover:border-[#404040]"
                            >
                                <img
                                    src={image.preview}
                                    alt={`Attachment ${index + 1}`}
                                    className="aspect-video w-full object-cover"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleRemoveImage(image.id)
                                    }
                                    disabled={creating}
                                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md border border-[#383838] bg-[#090909]/90 text-[#D4D4D4] opacity-100 transition-colors hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                                    aria-label="Remove image"
                                >
                                    <LuX size={15} />
                                </button>

                                <div className="border-t border-[#262626] px-2.5 py-2">
                                    <p className="truncate text-xs font-medium text-[#D4D4D4]">
                                        {image.file.name}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BugAttachments;